using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SprayArchive.Api.Dtos;
using SprayArchive.Api.Services;

namespace SprayArchive.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/graffiti/{graffitiId:guid}/like")]
[ProducesResponseType<LikeDto>(StatusCodes.Status200OK)]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
public class LikesController(ILikeService likeService, IAuthService authService) : ControllerBase
{
    [HttpGet]
    public Task<ActionResult<LikeDto>> Get(Guid graffitiId, CancellationToken cancellationToken) =>
        RunAsync(likeService.GetAsync, graffitiId, cancellationToken);

    [HttpPut]
    public Task<ActionResult<LikeDto>> Like(Guid graffitiId, CancellationToken cancellationToken) =>
        RunAsync(likeService.LikeAsync, graffitiId, cancellationToken);

    [HttpDelete]
    public Task<ActionResult<LikeDto>> Unlike(Guid graffitiId, CancellationToken cancellationToken) =>
        RunAsync(likeService.UnlikeAsync, graffitiId, cancellationToken);

    private async Task<ActionResult<LikeDto>> RunAsync(
        Func<Guid, Guid, CancellationToken, Task<LikeDto?>> action,
        Guid graffitiId,
        CancellationToken cancellationToken)
    {
        var user = await authService.GetCurrentUserAsync(User);
        if (user == null)
        {
            return Unauthorized();
        }

        var like = await action(graffitiId, user.Id, cancellationToken);
        return like == null ? NotFound() : Ok(like);
    }
}
