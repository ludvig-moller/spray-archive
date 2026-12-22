using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SprayArchive.Api.Dtos;
using SprayArchive.Api.Services;

namespace SprayArchive.Api.Controllers;

[ApiController]
[Route("api/graffiti")]
public class GraffitiController(IGraffitiService graffitiService, IAuthService authService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<GraffitiMapResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<GraffitiMapResponse>> GetInBounds(
        [FromQuery] BoundingBox bounds,
        [FromQuery] string? tag,
        CancellationToken cancellationToken)
    {
        var response = await graffitiService.GetInBoundsAsync(bounds, tag, cancellationToken);
        return Ok(response);
    }

    [Authorize]
    [HttpPost]
    [Consumes("multipart/form-data")]
    [ProducesResponseType<GraffitiDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<GraffitiDto>> Create(
        [FromForm] CreateGraffitiRequest request,
        CancellationToken cancellationToken)
    {
        var user = await authService.GetCurrentUserAsync(User);
        if (user == null)
        {
            return Unauthorized();
        }

        var result = await graffitiService.CreateAsync(request, user, cancellationToken);

        if (result.Graffiti is null)
        {
            foreach (var error in result.Errors)
            {
                ModelState.AddModelError(error.Field, error.Message);
            }

            return ValidationProblem();
        }

        return StatusCode(StatusCodes.Status201Created, result.Graffiti);
    }
}
