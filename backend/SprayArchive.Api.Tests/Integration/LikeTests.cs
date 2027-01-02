using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using NetTopologySuite.Geometries;
using SprayArchive.Api.Data;
using SprayArchive.Api.Dtos;
using SprayArchive.Api.Models;

namespace SprayArchive.Api.Tests.Integration;

public class LikeTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private HttpClient CreateClient() => factory.CreateClient(new WebApplicationFactoryClientOptions
    {
        BaseAddress = new Uri("https://localhost"),
    });

    private async Task<(HttpClient Client, string Username)> CreateLoggedInClientAsync()
    {
        var client = CreateClient();
        var username = $"user-{Guid.NewGuid():N}";

        var response = await client.PostAsJsonAsync(
            "/api/auth/register",
            new RegisterRequest { Username = username, Email = $"{username}@test.com", Password = "Correct-horse1" },
            TestContext.Current.CancellationToken);
        response.EnsureSuccessStatusCode();

        return (client, username);
    }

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

    private static async Task<HttpResponseMessage> SendAsync(HttpClient client, string method, Guid graffitiId)
    {
        using var request = new HttpRequestMessage(new HttpMethod(method), $"/api/graffiti/{graffitiId}/like");
        return await client.SendAsync(request, TestContext.Current.CancellationToken);
    }

    private static async Task<LikeDto> ReadLikeAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var like = await response.Content.ReadFromJsonAsync<LikeDto>(TestContext.Current.CancellationToken);
        Assert.NotNull(like);
        return like;
    }

    [Fact]
    public async Task Like_NotLikedBefore_SavesLike()
    {
        var graffitiId = await SeedGraffitiAsync();
        var (client, _) = await CreateLoggedInClientAsync();
        Assert.Equal(new LikeDto(false, 0), await ReadLikeAsync(await SendAsync(client, "GET", graffitiId)));

        var like = await ReadLikeAsync(await SendAsync(client, "PUT", graffitiId));

        Assert.Equal(new LikeDto(true, 1), like);
        Assert.Equal(like, await ReadLikeAsync(await SendAsync(client, "GET", graffitiId)));
    }

    [Fact]
    public async Task Like_AlreadyLiked_CountsOnce()
    {
        var graffitiId = await SeedGraffitiAsync();
        var (client, _) = await CreateLoggedInClientAsync();
        await ReadLikeAsync(await SendAsync(client, "PUT", graffitiId));

        var like = await ReadLikeAsync(await SendAsync(client, "PUT", graffitiId));

        Assert.Equal(new LikeDto(true, 1), like);
    }

    [Fact]
    public async Task Like_SeveralAtTheSameTime_CountsOnce()
    {
        var graffitiId = await SeedGraffitiAsync();
        var (client, _) = await CreateLoggedInClientAsync();

        var responses = await Task.WhenAll(
            Enumerable.Range(0, 10).Select(_ => SendAsync(client, "PUT", graffitiId)));

        foreach (var response in responses)
        {
            Assert.Equal(new LikeDto(true, 1), await ReadLikeAsync(response));
        }
    }

    [Fact]
    public async Task Unlike_Liked_RemovesLike()
    {
        var graffitiId = await SeedGraffitiAsync();
        var (client, _) = await CreateLoggedInClientAsync();
        await ReadLikeAsync(await SendAsync(client, "PUT", graffitiId));

        var like = await ReadLikeAsync(await SendAsync(client, "DELETE", graffitiId));

        Assert.Equal(new LikeDto(false, 0), like);
        Assert.Equal(like, await ReadLikeAsync(await SendAsync(client, "GET", graffitiId)));
    }

    [Fact]
    public async Task Unlike_NotLiked_ChangesNothing()
    {
        var graffitiId = await SeedGraffitiAsync();
        var (client, _) = await CreateLoggedInClientAsync();

        var like = await ReadLikeAsync(await SendAsync(client, "DELETE", graffitiId));

        Assert.Equal(new LikeDto(false, 0), like);
    }

    [Fact]
    public async Task Like_TwoUsers_KeepsTheirLikesApart()
    {
        var graffitiId = await SeedGraffitiAsync();
        var (first, _) = await CreateLoggedInClientAsync();
        var (second, _) = await CreateLoggedInClientAsync();

        await ReadLikeAsync(await SendAsync(first, "PUT", graffitiId));
        Assert.Equal(new LikeDto(false, 1), await ReadLikeAsync(await SendAsync(second, "GET", graffitiId)));

        Assert.Equal(new LikeDto(true, 2), await ReadLikeAsync(await SendAsync(second, "PUT", graffitiId)));

        Assert.Equal(new LikeDto(false, 1), await ReadLikeAsync(await SendAsync(first, "DELETE", graffitiId)));
        Assert.Equal(new LikeDto(true, 1), await ReadLikeAsync(await SendAsync(second, "GET", graffitiId)));
    }

    [Theory]
    [InlineData("GET")]
    [InlineData("PUT")]
    [InlineData("DELETE")]
    public async Task AnyMethod_UnknownGraffiti_ReturnsNotFound(string method)
    {
        var (client, _) = await CreateLoggedInClientAsync();

        var response = await SendAsync(client, method, Guid.NewGuid());

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>(TestContext.Current.CancellationToken);
        Assert.Equal((int)HttpStatusCode.NotFound, problem?.Status);
    }

    [Theory]
    [InlineData("GET")]
    [InlineData("PUT")]
    [InlineData("DELETE")]
    public async Task AnyMethod_WithoutCookie_ReturnsUnauthorized(string method)
    {
        var graffitiId = await SeedGraffitiAsync();

        var response = await SendAsync(CreateClient(), method, graffitiId);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Like_DeletedUser_ReturnsUnauthorized()
    {
        var graffitiId = await SeedGraffitiAsync();
        var (client, username) = await CreateLoggedInClientAsync();
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            await db.Users.Where(u => u.UserName == username)
                .ExecuteDeleteAsync(TestContext.Current.CancellationToken);
        }

        var response = await SendAsync(client, "PUT", graffitiId);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
