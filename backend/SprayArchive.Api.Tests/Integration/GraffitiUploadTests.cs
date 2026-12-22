using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SprayArchive.Api.Data;
using SprayArchive.Api.Dtos;

namespace SprayArchive.Api.Tests.Integration;

public class GraffitiUploadTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly byte[] _photo =
        File.ReadAllBytes(Path.Combine(AppContext.BaseDirectory, "TestData", "photo.jpg"));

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

    private static Dictionary<string, string> RequiredFields(string latitude = "59.33", string longitude = "18.07") =>
        new() { ["latitude"] = latitude, ["longitude"] = longitude };

    private static async Task<HttpResponseMessage> UploadAsync(
        HttpClient client, Dictionary<string, string> fields, byte[]? photo)
    {
        using var form = new MultipartFormDataContent();
        foreach (var (name, value) in fields)
        {
            form.Add(new StringContent(value), name);
        }

        if (photo != null)
        {
            form.Add(new ByteArrayContent(photo), "photo", "photo.jpg");
        }

        return await client.PostAsync("/api/graffiti", form, TestContext.Current.CancellationToken);
    }

    private static async Task<GraffitiDto> ReadCreatedAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var graffiti = await response.Content.ReadFromJsonAsync<GraffitiDto>(TestContext.Current.CancellationToken);
        Assert.NotNull(graffiti);
        return graffiti;
    }

    private async Task AssertRejectedAsync(HttpResponseMessage response, string expectedField, int filesBefore)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>(
            TestContext.Current.CancellationToken);
        Assert.NotNull(problem);
        Assert.Equal(expectedField, Assert.Single(problem.Errors.Keys));
        Assert.Equal(filesBefore, CountFiles());
    }

    private int CountFiles() => Directory.GetFiles(factory.UploadsPath).Length;

    [Fact]
    public async Task Create_AllFields_StoresGraffitiAndImage()
    {
        var (client, username) = await CreateLoggedInClientAsync();
        var fields = RequiredFields("40.25", "50.75");
        fields["tag"] = " Dyre ";
        fields["description"] = "Behind the station";
        fields["photographedAt"] = "2026-05-17";

        var graffiti = await ReadCreatedAsync(await UploadAsync(client, fields, _photo));

        Assert.Equal((40.25, 50.75), (graffiti.Latitude, graffiti.Longitude));
        Assert.Equal("DYRE", graffiti.Tag);
        Assert.Equal("Behind the station", graffiti.Description);
        Assert.Equal(new DateOnly(2026, 5, 17), graffiti.PhotographedAt);
        Assert.Equal(username, graffiti.Username);
        Assert.NotEqual(default, graffiti.CreatedAt);

        Assert.Matches(@"^/uploads/[0-9a-f-]{36}\.jpg$", graffiti.ImageUrl);
        Assert.True(File.Exists(Path.Combine(factory.UploadsPath, Path.GetFileName(graffiti.ImageUrl))));

        var map = await client.GetFromJsonAsync<GraffitiMapResponse>(
            "/api/graffiti?bounds=50,40,51,41", TestContext.Current.CancellationToken);
        Assert.NotNull(map);
        Assert.Equal(new GraffitiMarkerDto(graffiti.Id, 40.25, 50.75, "DYRE"), Assert.Single(map.Items));
    }

    [Fact]
    public async Task Create_OnlyRequiredFields_LeavesTheRestEmpty()
    {
        var (client, _) = await CreateLoggedInClientAsync();
        var fields = RequiredFields();
        fields["tag"] = "  ";

        var graffiti = await ReadCreatedAsync(await UploadAsync(client, fields, _photo));

        Assert.Null(graffiti.Tag);
        Assert.Null(graffiti.Description);
        Assert.Null(graffiti.PhotographedAt);
    }

    [Fact]
    public async Task Create_WithoutCookie_ReturnsUnauthorized()
    {
        var response = await UploadAsync(CreateClient(), RequiredFields(), _photo);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Create_DeletedUser_ReturnsUnauthorized()
    {
        var (client, username) = await CreateLoggedInClientAsync();
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            await db.Users.Where(u => u.UserName == username)
                .ExecuteDeleteAsync(TestContext.Current.CancellationToken);
        }

        var response = await UploadAsync(client, RequiredFields(), _photo);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("latitude", null)]
    [InlineData("latitude", "abc")]
    [InlineData("latitude", "NaN")]
    [InlineData("latitude", "90.1")]
    [InlineData("longitude", null)]
    [InlineData("longitude", "-180.1")]
    [InlineData("tag", "a tag that is too long")]
    [InlineData("photographedAt", "yesterday")]
    [InlineData("photographedAt", "2999-01-01")]
    public async Task Create_InvalidField_ReturnsErrorForField(string field, string? value)
    {
        var (client, _) = await CreateLoggedInClientAsync();
        var filesBefore = CountFiles();
        var fields = RequiredFields();
        fields.Remove(field);
        if (value != null)
        {
            fields[field] = value;
        }

        var response = await UploadAsync(client, fields, _photo);

        await AssertRejectedAsync(response, field, filesBefore);
    }

    [Fact]
    public async Task Create_TooLongDescription_ReturnsErrorForField()
    {
        var (client, _) = await CreateLoggedInClientAsync();
        var filesBefore = CountFiles();
        var fields = RequiredFields();
        fields["description"] = new string('a', 1001);

        var response = await UploadAsync(client, fields, _photo);

        await AssertRejectedAsync(response, "description", filesBefore);
    }

    [Fact]
    public async Task Create_MissingOrInvalidPhoto_ReturnsErrorForPhoto()
    {
        var (client, _) = await CreateLoggedInClientAsync();
        var filesBefore = CountFiles();
        byte[]?[] photos = [null, "not an image"u8.ToArray()];

        foreach (var photo in photos)
        {
            var response = await UploadAsync(client, RequiredFields(), photo);

            await AssertRejectedAsync(response, "photo", filesBefore);
        }
    }

    [Fact]
    public async Task Create_MachineUsesDecimalComma_StillParsesDecimalPoint()
    {
        var (client, _) = await CreateLoggedInClientAsync();
        var originalCulture = CultureInfo.DefaultThreadCurrentCulture;
        CultureInfo.DefaultThreadCurrentCulture = new CultureInfo("sv-SE");

        try
        {
            var response = await UploadAsync(client, RequiredFields(), _photo);

            var graffiti = await ReadCreatedAsync(response);
            Assert.Equal((59.33, 18.07), (graffiti.Latitude, graffiti.Longitude));
        }
        finally
        {
            CultureInfo.DefaultThreadCurrentCulture = originalCulture;
        }
    }
}
