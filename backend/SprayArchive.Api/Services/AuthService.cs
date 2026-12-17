using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using SprayArchive.Api.Dtos;
using SprayArchive.Api.Models;

namespace SprayArchive.Api.Services;

public class AuthService(
    UserManager<User> userManager,
    SignInManager<User> signInManager,
    ITokenService tokenService) : IAuthService
{
    private AuthSession CreateSession(User user) => new(ToDto(user), tokenService.CreateToken(user));

    private static CurrentUserDto ToDto(User user) => new(user.Id, user.UserName!);

    private static FieldError ToFieldError(IdentityError error)
    {
        var field = error.Code switch
        {
            nameof(IdentityErrorDescriber.DuplicateUserName) or nameof(IdentityErrorDescriber.InvalidUserName)
                => "username",
            nameof(IdentityErrorDescriber.DuplicateEmail) or nameof(IdentityErrorDescriber.InvalidEmail)
                => "email",
            _ when error.Code.StartsWith("Password") => "password",
            _ => string.Empty,
        };

        return new FieldError(field, error.Description);
    }

    public async Task<CurrentUserDto?> GetCurrentUserAsync(ClaimsPrincipal principal)
    {
        var user = await userManager.GetUserAsync(principal);
        return user == null ? null : ToDto(user);
    }

    public async Task<RegisterResult> RegisterAsync(RegisterRequest request)
    {
        var user = new User { UserName = request.Username, Email = request.Email };

        var result = await userManager.CreateAsync(user, request.Password);

        return result.Succeeded
            ? new RegisterResult(CreateSession(user), [])
            : new RegisterResult(null, result.Errors.Select(ToFieldError).ToList());
    }

    public async Task<AuthSession?> LoginAsync(LoginRequest request)
    {
        var user = request.UsernameOrEmail.Contains('@')
            ? await userManager.FindByEmailAsync(request.UsernameOrEmail)
            : await userManager.FindByNameAsync(request.UsernameOrEmail);

        if (user == null)
        {
            return null;
        }

        var result = await signInManager.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true);

        return result.Succeeded ? CreateSession(user) : null;
    }
}
