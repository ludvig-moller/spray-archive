using System.ComponentModel.DataAnnotations;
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
        [FromQuery, Range(0, 22)] int? zoom,
        CancellationToken cancellationToken)
    {
        var response = await graffitiService.GetInBoundsAsync(bounds, tag, zoom, cancellationToken);
        return Ok(response);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType<GraffitiDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<GraffitiDto>> GetById(Guid id, CancellationToken cancellationToken)
    {
        var graffiti = await graffitiService.GetByIdAsync(id, cancellationToken);
        return graffiti == null ? NotFound() : Ok(graffiti);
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
