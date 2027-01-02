using SprayArchive.Api.Dtos;

namespace SprayArchive.Api.Services;

public enum DeleteCommentResult
{
    Deleted,
    NotFound,
    NotOwner,
}

public interface ICommentService
{
    Task<IReadOnlyList<CommentDto>?> GetAsync(Guid graffitiId, CancellationToken cancellationToken);

    Task<CommentDto?> CreateAsync(
        Guid graffitiId, CreateCommentRequest request, CurrentUserDto user, CancellationToken cancellationToken);

    Task<DeleteCommentResult> DeleteAsync(
        Guid graffitiId, Guid commentId, Guid userId, CancellationToken cancellationToken);
}
