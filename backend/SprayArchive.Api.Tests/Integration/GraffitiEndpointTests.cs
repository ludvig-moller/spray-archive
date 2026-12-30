using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using NetTopologySuite.Geometries;
using SprayArchive.Api.Data;
using SprayArchive.Api.Dtos;
using SprayArchive.Api.Models;

namespace SprayArchive.Api.Tests.Integration;

public class GraffitiEndpointTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task GetInBounds_ReturnsOnlyGraffitInsideBounds()
    {
        var ids = await SeedAsync(
            (10.2, 10.7, null), // inside
            (11.5, 10.5, null), // east of bounds
            (10.5, 9.5, null)); // south of bounds

        var response = await GetAsync("/api/graffiti?bounds=10,10,11,11");

        var marker = Assert.Single(response.Items);
        Assert.Equal(ids[0], marker.Id);
        Assert.Equal(10.7, marker.Latitude);
        Assert.Equal(10.2, marker.Longitude);
    }

    [Fact]
    public async Task GetInBounds_GraffitiOnEdge_IsIncluded()
    {
        var ids = await SeedAsync((21, 20.5, null));

        var response = await GetAsync("/api/graffiti?bounds=20,20,21,21");

        Assert.Equal(ids[0], Assert.Single(response.Items).Id);
    }

    [Fact]
    public async Task GetInBounds_WithTag_ReturnsMatchingTagRegardlessOfCase()
    {
        var ids = await SeedAsync(
            (30.5, 30.5, "DYRE"),
            (30.6, 30.6, "OTHER"),
            (30.7, 30.7, null));

        var response = await GetAsync("/api/graffiti?bounds=30,30,31,31&tag=dyre");

        var marker = Assert.Single(response.Items);
        Assert.Equal(ids[0], marker.Id);
        Assert.Equal("DYRE", marker.Tag);
    }

    [Fact]
    public async Task GetInBounds_WithoutZoom_DoesNotGroup()
    {
        await SeedAsync((40.5, 40.5, null), (40.5, 40.5, null));

        var response = await GetAsync("/api/graffiti?bounds=40,40,41,41");

        Assert.Equal(2, response.Items.Count);
        Assert.Empty(response.Clusters);
    }

    [Fact]
    public async Task GetInBounds_ZoomedOut_GroupsGraffitiThatAreClose()
    {
        // At zoom 3 a cell is 11.25 degrees wide, e.g. longitude 45 to 56.25
        var ids = await SeedAsync(
            (50, 50, "DYRE"),
            (51, 51, "OTHER"),
            (65, 50, "ALONE"));

        var response = await GetAsync("/api/graffiti?bounds=46,49,70,55&zoom=3");

        var cluster = Assert.Single(response.Clusters);
        Assert.Equal(2, cluster.Count);
        Assert.Equal(50.5, cluster.Latitude, precision: 6);
        Assert.Equal(50.5, cluster.Longitude, precision: 6);
        Assert.Equal(new GraffitiMarkerDto(ids[2], 50, 65, "ALONE"), Assert.Single(response.Items));
    }

    [Fact]
    public async Task GetInBounds_ZoomedIn_KeepsTheSameGraffitiSeparate()
    {
        var ids = await SeedAsync((-50, 50, null), (-51, 51, null));

        var response = await GetAsync("/api/graffiti?bounds=-55,49,-46,55&zoom=10");

        Assert.Equal(ids.Order(), response.Items.Select(i => i.Id).Order());
        Assert.Empty(response.Clusters);
    }

    [Fact]
    public async Task GetInBounds_WithTagAndZoom_GroupsOnlyMatchingTag()
    {
        await SeedAsync(
            (-80, -20, "DYRE"),
            (-79.5, -20.5, "OTHER"),
            (-79, -21, "DYRE"));

        var response = await GetAsync("/api/graffiti?bounds=-85,-25,-75,-15&zoom=3&tag=dyre");

        Assert.Equal(2, Assert.Single(response.Clusters).Count);
        Assert.Empty(response.Items);
    }

    [Fact]
    public async Task GetInBounds_WithZoomAndGraffitiAtThePole_SkipsThePole()
    {
        var ids = await SeedAsync((100, 50, null), (100, 90, null));

        var response = await GetAsync("/api/graffiti?bounds=95,40,110,90&zoom=3");

        Assert.Equal(ids[0], Assert.Single(response.Items).Id);
        Assert.Empty(response.Clusters);
    }

    [Theory]
    [InlineData("-1")]
    [InlineData("23")]
    [InlineData("abc")]
    public async Task GetInBounds_InvalidZoom_ReturnsBadRequest(string zoom)
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync(
            $"/api/graffiti?bounds=10,10,11,11&zoom={zoom}", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>(
            TestContext.Current.CancellationToken);
        Assert.NotNull(problem);
        Assert.Contains("zoom", problem.Errors.Keys);
    }

    [Theory]
    [InlineData("/api/graffiti")]
    [InlineData("/api/graffiti?bounds=abc")]
    [InlineData("/api/graffiti?bounds=10,20,11")]
    [InlineData("/api/graffiti?bounds=10,21,11,20")]
    public async Task GetInBounds_MissingOrInvalidBounds_ReturnsBadRequest(string url)
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync(url, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>(
            TestContext.Current.CancellationToken);
        Assert.NotNull(problem);
        Assert.Contains("bounds", problem.Errors.Keys);
    }

    private async Task<GraffitiMapResponse> GetAsync(string url)
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync(url, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<GraffitiMapResponse>(
            TestContext.Current.CancellationToken);
        Assert.NotNull(body);
        return body;
    }

    private async Task<Guid[]> SeedAsync(params (double Longitude, double Latitude, string? Tag)[] points)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var user = new User
        {
            UserName = $"user-{Guid.NewGuid():N}",
            Email = $"{Guid.NewGuid():N}@test.com",
            PasswordHash = "not-a-real-hash",
        };

        var graffiti = points
            .Select(p => new Graffiti
            {
                User = user,
                ImageUrl = "/uploads/test.jpg",
                Tag = p.Tag,
                Location = new Point(p.Longitude, p.Latitude) { SRID = 4326 },
            })
            .ToList();

        db.Graffiti.AddRange(graffiti);
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);

        return graffiti.Select(g => g.Id).ToArray();
    }
}
