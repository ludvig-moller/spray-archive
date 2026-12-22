namespace SprayArchive.Api.Services;

public interface IImageStorage
{
    Task<string> SaveAsync(byte[] jpeg);
    void Delete(string imageUrl);
}
