using SprayArchive.Api.Models;

namespace SprayArchive.Api.Services;

public interface ITokenService
{
    AccessToken CreateToken(User user);
}

public record AccessToken(string Value, DateTimeOffset ExpiresAt);
