using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using NetTopologySuite.Geometries;
using SprayArchive.Api.Data;
using SprayArchive.Api.Dtos;
using SprayArchive.Api.Models;

namespace SprayArchive.Api.Tests.Integration;

public class CommentTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private async Task<Guid> SeedGraffitiAsync()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var graffiti = new Graffiti
        {
            User = new User { UserName = $"user-{Guid.NewGuid():N}", Email = $"{Guid.NewGuid():N}@test.com" },
            ImageUrl = "/uploads/test.jpg",
            Location = new Point(18.07, 59.33) { SRID = 4326 },
        };

        db.Graffiti.Add(graffiti);
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);

        return graffiti.Id;
    }

    private static string Url(Guid graffitiId) => $"/api/graffiti/{graffitiId}/comments";

    private static Task<HttpResponseMessage> PostAsync(HttpClient client, Guid graffitiId, string? content) =>
        client.PostAsJsonAsync(Url(graffitiId), new { content }, TestContext.Current.CancellationToken);

    private static async Task<CommentDto> PostCommentAsync(HttpClient client, Guid graffitiId, string content)
    {
        var response = await PostAsync(client, graffitiId, content);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var comment = await response.Content.ReadFromJsonAsync<CommentDto>(TestContext.Current.CancellationToken);
        Assert.NotNull(comment);
        return comment;
    }

    private static Task<HttpResponseMessage> DeleteAsync(HttpClient client, Guid graffitiId, Guid commentId) =>
        client.DeleteAsync($"{Url(graffitiId)}/{commentId}", TestContext.Current.CancellationToken);

    private async Task<List<CommentDto>> GetCommentsAsync(Guid graffitiId)
    {
        var comments = await factory.CreateClient().GetFromJsonAsync<List<CommentDto>>(
            Url(graffitiId), TestContext.Current.CancellationToken);
        Assert.NotNull(comments);
        return comments;
    }

    [Fact]
    public async Task Create_ValidComment_CanBeReadWithoutLogin()
    {
        var graffitiId = await SeedGraffitiAsync();
        var (client, username) = await factory.CreateLoggedInClientAsync();
        Assert.Empty(await GetCommentsAsync(graffitiId));

        var created = await PostCommentAsync(client, graffitiId, "  Great colours!\nStill there?  ");

        Assert.Equal("Great colours!\nStill there?", created.Content);
        Assert.Equal(username, created.Username);
        Assert.NotEqual(default, created.CreatedAt);
        Assert.Equal(DateTimeKind.Utc, created.CreatedAt.Kind);
        Assert.Equal(created, Assert.Single(await GetCommentsAsync(graffitiId)));
    }

    [Fact]
    public async Task Get_SeveralComments_ReturnsOnlyThisGraffitisNewestFirst()
    {
        var graffitiId = await SeedGraffitiAsync();
        var (first, _) = await factory.CreateLoggedInClientAsync();
        var (second, _) = await factory.CreateLoggedInClientAsync();
        await PostCommentAsync(first, graffitiId, "one");
        await PostCommentAsync(second, graffitiId, "two");
        await PostCommentAsync(first, graffitiId, "three");
        await PostCommentAsync(first, await SeedGraffitiAsync(), "other graffiti");

        var comments = await GetCommentsAsync(graffitiId);

        Assert.Equal(["three", "two", "one"], comments.Select(c => c.Content));
    }

    [Fact]
    public async Task Create_MaxLength_IsSaved()
    {
        var graffitiId = await SeedGraffitiAsync();
        var (client, _) = await factory.CreateLoggedInClientAsync();

        var created = await PostCommentAsync(client, graffitiId, new string('a', 1000));

        Assert.Equal(1000, created.Content.Length);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData(" \n ")]
    [InlineData("too long")]
    public async Task Create_InvalidContent_ReturnsErrorForContent(string? content)
    {
        var graffitiId = await SeedGraffitiAsync();
        var (client, _) = await factory.CreateLoggedInClientAsync();

        var response = await PostAsync(client, graffitiId, content == "too long" ? new string('a', 1001) : content);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>(
            TestContext.Current.CancellationToken);
        Assert.NotNull(problem);
        Assert.Equal("content", Assert.Single(problem.Errors.Keys));
        Assert.Empty(await GetCommentsAsync(graffitiId));
    }

    [Fact]
    public async Task Delete_OwnComment_RemovesOnlyThatComment()
    {
        var graffitiId = await SeedGraffitiAsync();
        var (client, _) = await factory.CreateLoggedInClientAsync();
        var kept = await PostCommentAsync(client, graffitiId, "keep");
        var removed = await PostCommentAsync(client, graffitiId, "remove");

        var response = await DeleteAsync(client, graffitiId, removed.Id);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(kept, Assert.Single(await GetCommentsAsync(graffitiId)));
    }

    [Fact]
    public async Task Delete_SomeoneElsesComment_ReturnsForbiddenAndKeepsIt()
    {
        var graffitiId = await SeedGraffitiAsync();
        var (owner, _) = await factory.CreateLoggedInClientAsync();
        var (other, _) = await factory.CreateLoggedInClientAsync();
        var comment = await PostCommentAsync(owner, graffitiId, "mine");

        var response = await DeleteAsync(other, graffitiId, comment.Id);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Single(await GetCommentsAsync(graffitiId));
    }

    [Fact]
    public async Task Delete_WrongGraffitiOrUnknownComment_ReturnsNotFound()
    {
        var graffitiId = await SeedGraffitiAsync();
        var (client, _) = await factory.CreateLoggedInClientAsync();
        var comment = await PostCommentAsync(client, graffitiId, "mine");

        var wrongGraffiti = await DeleteAsync(client, await SeedGraffitiAsync(), comment.Id);
        var unknownComment = await DeleteAsync(client, graffitiId, Guid.NewGuid());

        Assert.Equal(HttpStatusCode.NotFound, wrongGraffiti.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, unknownComment.StatusCode);
        Assert.Single(await GetCommentsAsync(graffitiId));
    }

    [Fact]
    public async Task GetAndCreate_UnknownGraffiti_ReturnNotFound()
    {
        var (client, _) = await factory.CreateLoggedInClientAsync();

        var get = await client.GetAsync(Url(Guid.NewGuid()), TestContext.Current.CancellationToken);
        var create = await PostAsync(client, Guid.NewGuid(), "hello");

        Assert.Equal(HttpStatusCode.NotFound, get.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, create.StatusCode);
    }

    [Fact]
    public async Task CreateAndDelete_WithoutCookie_ReturnUnauthorized()
    {
        var graffitiId = await SeedGraffitiAsync();
        var (owner, _) = await factory.CreateLoggedInClientAsync();
        var comment = await PostCommentAsync(owner, graffitiId, "mine");
        var visitor = factory.CreateHttpsClient();

        var create = await PostAsync(visitor, graffitiId, "hello");
        var delete = await DeleteAsync(visitor, graffitiId, comment.Id);

        Assert.Equal(HttpStatusCode.Unauthorized, create.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, delete.StatusCode);
        Assert.Single(await GetCommentsAsync(graffitiId));
    }

    [Fact]
    public async Task Create_DeletedUser_ReturnsUnauthorized()
    {
        var graffitiId = await SeedGraffitiAsync();
        var (client, username) = await factory.CreateLoggedInClientAsync();
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            await db.Users.Where(u => u.UserName == username)
                .ExecuteDeleteAsync(TestContext.Current.CancellationToken);
        }

        var response = await PostAsync(client, graffitiId, "hello");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
