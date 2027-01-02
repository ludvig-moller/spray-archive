using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SprayArchive.Api.Dtos;
using SprayArchive.Api.Services;

namespace SprayArchive.Api.Controllers;

[ApiController]
[Route("api/graffiti/{graffitiId:guid}/comments")]
public class CommentsController(ICommentService commentService, IAuthService authService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<CommentDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<IReadOnlyList<CommentDto>>> Get(
        Guid graffitiId, CancellationToken cancellationToken)
    {
        var comments = await commentService.GetAsync(graffitiId, cancellationToken);
        return comments == null ? NotFound() : Ok(comments);
    }

    [Authorize]
    [HttpPost]
    [ProducesResponseType<CommentDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CommentDto>> Create(
        Guid graffitiId, CreateCommentRequest request, CancellationToken cancellationToken)
    {
        var user = await authService.GetCurrentUserAsync(User);
        if (user == null)
        {
            return Unauthorized();
        }

        var comment = await commentService.CreateAsync(graffitiId, request, user, cancellationToken);
        return comment == null ? NotFound() : StatusCode(StatusCodes.Status201Created, comment);
    }

    [Authorize]
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(Guid graffitiId, Guid id, CancellationToken cancellationToken)
    {
        var user = await authService.GetCurrentUserAsync(User);
        if (user == null)
        {
            return Unauthorized();
        }

        var result = await commentService.DeleteAsync(graffitiId, id, user.Id, cancellationToken);
        return result switch
        {
            DeleteCommentResult.Deleted => NoContent(),
            DeleteCommentResult.NotOwner => Forbid(),
            _ => NotFound(),
        };
    }
}
