using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using SprayArchive.Api.Models;
using SprayArchive.Api.Services;

namespace SprayArchive.Api.Tests.Unit.Services;

public class TokenServiceTests
{
    private static readonly JwtOptions _options = new()
    {
        Key = "unit-test-key-that-is-at-least-32-characters",
        Issuer = "test-issuer",
        Audience = "test-audience",
        ExpiresInDays = 7,
    };

    private static readonly User _user = new() { Id = Guid.NewGuid(), UserName = "dyre" };

    private readonly TokenService _tokenService = new(Options.Create(_options));

    [Fact]
    public void CreateToken_ContainsUserIdAndName()
    {
        var token = _tokenService.CreateToken(_user);

        var jwt = new JsonWebToken(token.Value);
        Assert.Equal(_user.Id.ToString(), jwt.Subject);
        Assert.Equal("dyre", jwt.GetClaim(JwtRegisteredClaimNames.Name).Value);
    }

    [Fact]
    public void CreateToken_ExpiresAfterConfiguredDays()
    {
        var token = _tokenService.CreateToken(_user);

        var jwt = new JsonWebToken(token.Value);
        Assert.Equal(TimeSpan.FromDays(7), jwt.ValidTo - jwt.ValidFrom);
        Assert.Equal(token.ExpiresAt.UtcDateTime, jwt.ValidTo, TimeSpan.FromSeconds(1));
    }

    [Theory]
    [InlineData("unit-test-key-that-is-at-least-32-characters", true)]
    [InlineData("another-key-that-is-also-at-least-32-characters", false)]
    public async Task CreateToken_IsOnlyValidWithTheSameKey(string key, bool expected)
    {
        var token = _tokenService.CreateToken(_user);

        var result = await new JsonWebTokenHandler().ValidateTokenAsync(token.Value, new TokenValidationParameters
        {
            ValidIssuer = _options.Issuer,
            ValidAudience = _options.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),
        });

        Assert.Equal(expected, result.IsValid);
    }
}
