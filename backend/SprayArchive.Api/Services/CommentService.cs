using Microsoft.EntityFrameworkCore;
using SprayArchive.Api.Data;
using SprayArchive.Api.Dtos;
using SprayArchive.Api.Models;

namespace SprayArchive.Api.Services;

public class CommentService(AppDbContext db) : ICommentService
{
    public async Task<IReadOnlyList<CommentDto>?> GetAsync(Guid graffitiId, CancellationToken cancellationToken)
    {
        if (!await GraffitiExistsAsync(graffitiId, cancellationToken))
        {
            return null;
        }

        return await db.Comments
            .Where(c => c.GraffitiId == graffitiId)
            .OrderByDescending(c => c.CreatedAt)
            .ThenByDescending(c => c.Id)
            .Select(c => new CommentDto(c.Id, c.Content, c.CreatedAt, c.User.UserName!))
            .ToListAsync(cancellationToken);
    }

    public async Task<CommentDto?> CreateAsync(
        Guid graffitiId, CreateCommentRequest request, CurrentUserDto user, CancellationToken cancellationToken)
    {
        if (!await GraffitiExistsAsync(graffitiId, cancellationToken))
        {
            return null;
        }

        var comment = new Comment
        {
            GraffitiId = graffitiId,
            UserId = user.Id,
            Content = request.Content.Trim(),
        };

        db.Comments.Add(comment);
        await db.SaveChangesAsync(cancellationToken);

        return new CommentDto(comment.Id, comment.Content, comment.CreatedAt, user.Username);
    }

    public async Task<DeleteCommentResult> DeleteAsync(
        Guid graffitiId, Guid commentId, Guid userId, CancellationToken cancellationToken)
    {
        var comment = db.Comments.Where(c => c.Id == commentId && c.GraffitiId == graffitiId);

        var ownerId = await comment.Select(c => (Guid?)c.UserId).SingleOrDefaultAsync(cancellationToken);
        if (ownerId == null)
        {
            return DeleteCommentResult.NotFound;
        }

        if (ownerId != userId)
        {
            return DeleteCommentResult.NotOwner;
        }

        await comment.ExecuteDeleteAsync(cancellationToken);
        return DeleteCommentResult.Deleted;
    }

    private Task<bool> GraffitiExistsAsync(Guid graffitiId, CancellationToken cancellationToken) =>
        db.Graffiti.AnyAsync(g => g.Id == graffitiId, cancellationToken);
}
