using SprayArchive.Api.Dtos;

namespace SprayArchive.Api.Services;

// Every method returns null when the graffiti doesn't exist.
public interface ILikeService
{
    Task<LikeDto?> GetAsync(Guid graffitiId, Guid userId, CancellationToken cancellationToken);
    Task<LikeDto?> LikeAsync(Guid graffitiId, Guid userId, CancellationToken cancellationToken);
    Task<LikeDto?> UnlikeAsync(Guid graffitiId, Guid userId, CancellationToken cancellationToken);
}
