using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SprayArchive.Api.Dtos;
using SprayArchive.Api.Services;

namespace SprayArchive.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(IAuthService authService) : ControllerBase
{
    private void SetAuthCookie(AccessToken token) =>
        Response.Cookies.Append(JwtOptions.CookieName, token.Value, new CookieOptions
        {
            HttpOnly = true,
            Secure = true,
            SameSite = SameSiteMode.Strict,
            Expires = token.ExpiresAt,
        });

    [Authorize]
    [HttpGet("me")]
    [ProducesResponseType<CurrentUserDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<CurrentUserDto>> GetCurrentUser()
    {
        var user = await authService.GetCurrentUserAsync(User);
        return user == null ? Unauthorized() : Ok(user);
    }

    [HttpPost("register")]
    [ProducesResponseType<CurrentUserDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<CurrentUserDto>> Register(RegisterRequest request)
    {
        var result = await authService.RegisterAsync(request);

        if (result.Session is null)
        {
            foreach (var error in result.Errors)
            {
                ModelState.AddModelError(error.Field, error.Message);
            }

            return ValidationProblem();
        }

        SetAuthCookie(result.Session.Token);
        return CreatedAtAction(nameof(GetCurrentUser), result.Session.User);
    }
}
