using SprayArchive.Api.Dtos;

namespace SprayArchive.Api.Services;

public record CreateGraffitiResult(GraffitiDto? Graffiti, IReadOnlyList<FieldError> Errors);

public interface IGraffitiService
{
    Task<GraffitiMapResponse> GetInBoundsAsync(
        BoundingBox bounds, string? tag, int? zoom, CancellationToken cancellationToken);
    Task<GraffitiDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken);
    Task<CreateGraffitiResult> CreateAsync(
        CreateGraffitiRequest request, CurrentUserDto user, CancellationToken cancellationToken);
}
