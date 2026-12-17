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

    private static Task<HttpResponseMessage> LoginAsync(HttpClient client, string usernameOrEmail, string password) =>
    client.PostAsJsonAsync(
        "/api/auth/login",
        new LoginRequest { UsernameOrEmail = usernameOrEmail, Password = password },
        TestContext.Current.CancellationToken);

    private static async Task<string?> ReadDetailAsync(HttpResponseMessage response)
    {
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>(TestContext.Current.CancellationToken);
        return problem?.Detail;
    }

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

    [Theory]
    [InlineData("login-user")]
    [InlineData("LOGIN-user@test.com")]
    public async Task Login_WithUsernameOrEmail_LogsTheUserIn(string usernameOrEmail)
    {
        await RegisterAsync(CreateClient(), "login-user", "login-user@test.com");
        var client = CreateClient();

        var response = await LoginAsync(client, usernameOrEmail, Password);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var user = await client.GetFromJsonAsync<CurrentUserDto>(
            "/api/auth/me", TestContext.Current.CancellationToken);
        Assert.Equal("login-user", user?.Username);
    }

    [Fact]
    public async Task Login_WrongPasswordOrUnknownUser_ReturnsSameError()
    {
        await RegisterAsync(CreateClient(), "known-user", "known-user@test.com");

        var wrongPassword = await LoginAsync(CreateClient(), "known-user", "Wrong-password1");
        var unknownUser = await LoginAsync(CreateClient(), "unknown-user", Password);

        Assert.Equal(HttpStatusCode.Unauthorized, wrongPassword.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, unknownUser.StatusCode);
        Assert.False(wrongPassword.Headers.Contains("Set-Cookie"));
        Assert.Equal(await ReadDetailAsync(wrongPassword), await ReadDetailAsync(unknownUser));
    }

    [Fact]
    public async Task Login_AfterFiveFailedAttempts_RejectsCorrectPassword()
    {
        await RegisterAsync(CreateClient(), "locked-user", "locked-user@test.com");

        for (var i = 0; i < 5; i++)
        {
            await LoginAsync(CreateClient(), "locked-user", "Wrong-password1");
        }

        var response = await LoginAsync(CreateClient(), "locked-user", Password);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Logout_LoggedInUser_RemovesCookie()
    {
        var client = CreateClient();
        await RegisterAsync(client, "logout-user", "logout-user@test.com");

        var response = await client.PostAsync("/api/auth/logout", null, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var me = await client.GetAsync("/api/auth/me", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Unauthorized, me.StatusCode);
    }
}
