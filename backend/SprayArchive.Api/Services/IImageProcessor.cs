namespace SprayArchive.Api.Services;

public record ImageResult(byte[]? Jpeg, string? Error);

public interface IImageProcessor
{
    Task<ImageResult> ProcessAsync(Stream image, CancellationToken cancellationToken);
}
