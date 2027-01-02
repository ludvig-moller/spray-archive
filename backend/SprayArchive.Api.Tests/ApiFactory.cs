using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using SprayArchive.Api.Dtos;
using Testcontainers.PostgreSql;

namespace SprayArchive.Api.Tests;

public class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly PostgreSqlContainer _database = new PostgreSqlBuilder("postgis/postgis:18-3.7").Build();

    public string UploadsPath { get; } = Directory.CreateTempSubdirectory("spray-archive-tests-").FullName;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Default", _database.GetConnectionString());
        builder.UseSetting("Jwt:Key", "test-key-that-is-at-least-32-characters-long");
        builder.UseSetting("Uploads:Path", UploadsPath);
    }

    public HttpClient CreateHttpsClient() => CreateClient(new WebApplicationFactoryClientOptions
    {
        BaseAddress = new Uri("https://localhost"),
    });

    public async Task<(HttpClient Client, string Username)> CreateLoggedInClientAsync()
    {
        var client = CreateHttpsClient();
        var username = $"user-{Guid.NewGuid():N}";

        var response = await client.PostAsJsonAsync(
            "/api/auth/register",
            new RegisterRequest { Username = username, Email = $"{username}@test.com", Password = "Correct-horse1" },
            TestContext.Current.CancellationToken);
        response.EnsureSuccessStatusCode();

        return (client, username);
    }

    public async ValueTask InitializeAsync() => await _database.StartAsync();

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        await _database.DisposeAsync();
        Directory.Delete(UploadsPath, recursive: true);
        GC.SuppressFinalize(this);
    }
}
