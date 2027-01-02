using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using NetTopologySuite.Geometries;
using SprayArchive.Api.Data;
using SprayArchive.Api.Dtos;
using SprayArchive.Api.Models;

namespace SprayArchive.Api.Tests.Integration;

public class GraffitiByIdTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task GetById_ExistingGraffiti_ReturnsAllFields()
    {
        var (id, username) = await SeedAsync();
        var client = factory.CreateClient();

        var response = await client.GetAsync($"/api/graffiti/{id}", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var graffiti = await response.Content.ReadFromJsonAsync<GraffitiDto>(TestContext.Current.CancellationToken);
        Assert.NotNull(graffiti);
        Assert.Equal(id, graffiti.Id);
        Assert.Equal("/uploads/test.jpg", graffiti.ImageUrl);
        Assert.Equal(59.33, graffiti.Latitude);
        Assert.Equal(18.07, graffiti.Longitude);
        Assert.Equal("DYRE", graffiti.Tag);
        Assert.Equal("Under the bridge.", graffiti.Description);
        Assert.Equal(new DateOnly(2026, 12, 1), graffiti.PhotographedAt);
        Assert.Equal(DateTimeKind.Utc, graffiti.CreatedAt.Kind);
        Assert.Equal(username, graffiti.Username);
        Assert.Equal(1, graffiti.LikeCount);
    }

    [Theory]
    [InlineData("/api/graffiti/00000000-0000-0000-0000-000000000000")]
    [InlineData("/api/graffiti/not-a-uuid")]
    public async Task GetById_UnknownOrInvalidId_ReturnsNotFound(string url)
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync(url, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetById_UnknownId_ReturnsProblemDetails()
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync($"/api/graffiti/{Guid.NewGuid()}", TestContext.Current.CancellationToken);

        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>(TestContext.Current.CancellationToken);
        Assert.NotNull(problem);
        Assert.Equal((int)HttpStatusCode.NotFound, problem.Status);
    }

    private async Task<(Guid Id, string Username)> SeedAsync()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var user = new User
        {
            UserName = $"user-{Guid.NewGuid():N}",
            Email = $"{Guid.NewGuid():N}@test.com",
            PasswordHash = "not-a-real-hash",
        };

        var graffiti = new Graffiti
        {
            User = user,
            ImageUrl = "/uploads/test.jpg",
            Tag = "DYRE",
            Description = "Under the bridge.",
            PhotographedAt = new DateOnly(2026, 12, 1),
            Location = new Point(18.07, 59.33) { SRID = 4326 },
            Likes = [new Like { User = user }],
        };

        db.Graffiti.Add(graffiti);
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);

        return (graffiti.Id, user.UserName);
    }
}
