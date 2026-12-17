using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Testing;
using SprayArchive.Api.Dtos;

namespace SprayArchive.Api.Tests.Integration;

public class AuthEndpointTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private const string Password = "Correct-horse1";

    private HttpClient CreateClient() => factory.CreateClient(new WebApplicationFactoryClientOptions
    {
        BaseAddress = new Uri("https://localhost"),
    });

    private static Task<HttpResponseMessage> RegisterAsync(
        HttpClient client, string username, string email, string password = Password) =>
        client.PostAsJsonAsync(
            "/api/auth/register",
            new RegisterRequest { Username = username, Email = email, Password = password },
            TestContext.Current.CancellationToken);

    [Fact]
    public async Task Register_ValidRequest_LogsTheUserIn()
    {
        var client = CreateClient();

        var response = await RegisterAsync(client, "new-user", "new-user@test.com");

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var user = await client.GetFromJsonAsync<CurrentUserDto>(
            "/api/auth/me", TestContext.Current.CancellationToken);
        Assert.Equal("new-user", user?.Username);
    }

    [Fact]
    public async Task Register_ValidRequest_SetsProtectedCookie()
    {
        var response = await RegisterAsync(CreateClient(), "cookie-user", "cookie-user@test.com");

        var cookie = Assert.Single(response.Headers.GetValues("Set-Cookie"));
        Assert.StartsWith("spray_auth=", cookie);
        Assert.Contains("httponly", cookie);
        Assert.Contains("secure", cookie);
        Assert.Contains("samesite=strict", cookie);
    }

    [Theory]
    [InlineData("TAKEN", "free@test.com", Password, "username")]
    [InlineData("free", "TAKEN@test.com", Password, "email")]
    [InlineData("not@allowed", "free@test.com", Password, "username")]
    [InlineData("ab", "free@test.com", Password, "username")]
    [InlineData("free", "not-an-email", Password, "email")]
    [InlineData("free", "free@test.com", "Short1", "password")]
    [InlineData("free", "free@test.com", "no-uppercase-or-digit", "password")]
    public async Task Register_InvalidRequest_ReturnsErrorForField(
        string username, string email, string password, string expectedField)
    {
        await RegisterAsync(CreateClient(), "taken", "taken@test.com");

        var response = await RegisterAsync(CreateClient(), username, email, password);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.False(response.Headers.Contains("Set-Cookie"));
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>(
            TestContext.Current.CancellationToken);
        Assert.NotNull(problem);
        Assert.Equal(expectedField, Assert.Single(problem.Errors.Keys));
    }

    [Fact]
    public async Task GetCurrentUser_WithoutCookie_ReturnsUnauthorized()
    {
        var response = await CreateClient().GetAsync("/api/auth/me", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
