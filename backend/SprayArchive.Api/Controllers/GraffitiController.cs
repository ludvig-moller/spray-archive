using Microsoft.AspNetCore.Mvc;
using SprayArchive.Api.Dtos;
using SprayArchive.Api.Services;

namespace SprayArchive.Api.Controllers;

[ApiController]
[Route("api/graffiti")]
public class GraffitiController(IGraffitiService graffitiService) : ControllerBase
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
}
