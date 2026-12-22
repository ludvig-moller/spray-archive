using Microsoft.Extensions.Options;

namespace SprayArchive.Api.Services;

public class LocalImageStorage(IOptions<UploadsOptions> options) : IImageStorage
{
    private const string UrlPrefix = "/uploads/";

    public async Task<string> SaveAsync(byte[] jpeg)
    {
        var directory = Directory.CreateDirectory(options.Value.Path);
        var fileName = $"{Guid.NewGuid()}.jpg";

        await File.WriteAllBytesAsync(Path.Combine(directory.FullName, fileName), jpeg);

        return UrlPrefix + fileName;
    }

    public void Delete(string imageUrl) =>
        File.Delete(Path.Combine(options.Value.Path, Path.GetFileName(imageUrl)));
}
