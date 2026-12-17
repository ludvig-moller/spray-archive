using System.Security.Claims;
using SprayArchive.Api.Dtos;

namespace SprayArchive.Api.Services;

public record AuthSession(CurrentUserDto User, AccessToken Token);

public record RegisterResult(AuthSession? Session, IReadOnlyList<FieldError> Errors);

public record FieldError(string Field, string Message);

public interface IAuthService
{
    Task<RegisterResult> RegisterAsync(RegisterRequest request);
    Task<AuthSession?> LoginAsync(LoginRequest request);
    Task<CurrentUserDto?> GetCurrentUserAsync(ClaimsPrincipal principal);
}
