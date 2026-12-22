using System.Text;
using SkiaSharp;
using SprayArchive.Api.Services;

namespace SprayArchive.Api.Tests.Unit.Services;

public sealed class ImageProcessorTests : IDisposable
{
    private readonly ImageProcessor _processor = new();

    public void Dispose() => _processor.Dispose();

    private static byte[] ReadFile(string name) => File.ReadAllBytes(Path.Combine(AppContext.BaseDirectory, "TestData", name));

    private Task<ImageResult> ProcessAsync(byte[] image) =>
        _processor.ProcessAsync(new MemoryStream(image), TestContext.Current.CancellationToken);

    private async Task<SKBitmap> ProcessAndDecodeAsync(string fileName)
    {
        var result = await ProcessAsync(ReadFile(fileName));

        Assert.Null(result.Error);
        Assert.NotNull(result.Jpeg);
        using var codec = SKCodec.Create(new MemoryStream(result.Jpeg));
        Assert.Equal(SKEncodedImageFormat.Jpeg, codec.EncodedFormat);
        return SKBitmap.Decode(result.Jpeg);
    }

    [Theory]
    [InlineData("photo.jpg", 2048, 1536)]
    [InlineData("photo.png", 800, 600)]
    [InlineData("photo.webp", 800, 600)]
    public async Task Process_ReturnsJpegWithLimitedSize(string fileName, int expectedWidth, int expectedHeight)
    {
        using var output = await ProcessAndDecodeAsync(fileName);

        Assert.Equal((expectedWidth, expectedHeight), (output.Width, output.Height));
    }

    [Theory]
    [InlineData("rotated-90.jpg")]
    [InlineData("rotated-180.jpg")]
    [InlineData("rotated-270.jpg")]
    public async Task Process_RotatedPhoto_IsTurnedUpright(string fileName)
    {
        using var output = await ProcessAndDecodeAsync(fileName);

        Assert.Equal((200, 400), (output.Width, output.Height));
        Assert.True(IsRed(output.GetPixel(50, 100)));
        Assert.False(IsRed(output.GetPixel(150, 100)));
        Assert.False(IsRed(output.GetPixel(50, 300)));
        Assert.False(IsRed(output.GetPixel(150, 300)));
    }

    private static bool IsRed(SKColor color) => color.Red > 200 && color.Blue < 50;

    [Fact]
    public async Task Process_RemovesExif()
    {
        var input = ReadFile("photo.jpg");
        Assert.Contains("Exif", Encoding.Latin1.GetString(input));

        var result = await ProcessAsync(input);

        Assert.NotNull(result.Jpeg);
        Assert.DoesNotContain("Exif", Encoding.Latin1.GetString(result.Jpeg));
    }

    [Fact]
    public async Task Process_TransparentImage_GetsWhiteBackground()
    {
        using var output = await ProcessAndDecodeAsync("transparent.png");

        Assert.Equal(SKColors.White, output.GetPixel(10, 10));
    }

    [Fact]
    public async Task Process_NotAnImage_ReturnsError()
    {
        Assert.NotNull((await ProcessAsync("not an image"u8.ToArray())).Error);
        Assert.NotNull((await ProcessAsync([])).Error);
    }

    [Theory]
    [InlineData("photo.jpg")]
    [InlineData("photo.png")]
    [InlineData("photo.webp")]
    public async Task Process_TruncatedImage_ReturnsError(string fileName)
    {
        var image = ReadFile(fileName);

        var result = await ProcessAsync(image[..(image.Length / 2)]);

        Assert.Null(result.Jpeg);
        Assert.NotNull(result.Error);
    }

    [Fact]
    public async Task Process_TooManyPixels_ReturnsError()
    {
        var result = await ProcessAsync(ReadFile("51-megapixels.png"));

        Assert.Null(result.Jpeg);
        Assert.Contains("megapixels", result.Error);
    }
}
