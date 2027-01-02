namespace SprayArchive.Api.Dtos;

public record GraffitiDto(
    Guid Id,
    string ImageUrl,
    double Latitude,
    double Longitude,
    string? Tag,
    string? Description,
    DateOnly? PhotographedAt,
    DateTime CreatedAt,
    string Username,
    int LikeCount);
