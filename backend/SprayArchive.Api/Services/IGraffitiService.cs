using SprayArchive.Api.Dtos;

namespace SprayArchive.Api.Services;

public interface IGraffitiService
{
    Task<GraffitiMapResponse> GetInBoundsAsync(BoundingBox bounds, string? tag, CancellationToken cancellationToken);
}
