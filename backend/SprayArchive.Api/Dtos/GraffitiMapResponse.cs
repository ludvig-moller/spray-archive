namespace SprayArchive.Api.Dtos;

public record GraffitiMapResponse(
    IReadOnlyList<GraffitiMarkerDto> Items,
    IReadOnlyList<GraffitiClusterDto> Clusters);
