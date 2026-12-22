using SkiaSharp;

namespace SprayArchive.Api.Services;

public sealed class ImageProcessor : IImageProcessor, IDisposable
{
    public const int MaxOutputSide = 2048;
    private const long MaxPixels = 51_000_000;
    private const int JpegQuality = 85;

    private readonly SemaphoreSlim _slots = new(2);

    public async Task<ImageResult> ProcessAsync(Stream image, CancellationToken cancellationToken)
    {
        await _slots.WaitAsync(cancellationToken);
        try
        {
            return Process(image);
        }
        finally
        {
            _slots.Release();
        }
    }

    public void Dispose() => _slots.Dispose();

    private static ImageResult Process(Stream image)
    {
        using var data = SKData.Create(image);
        using var codec = data == null ? null : SKCodec.Create(data);

        if (codec?.EncodedFormat is not
            (SKEncodedImageFormat.Jpeg or SKEncodedImageFormat.Png or SKEncodedImageFormat.Webp))
        {
            return Failure("The photo must be a JPEG, PNG or WebP image.");
        }

        if ((long)codec.Info.Width * codec.Info.Height > MaxPixels)
        {
            return Failure("The photo can't be larger than 50 megapixels.");
        }

        var scale = Math.Min(1f, (float)MaxOutputSide / Math.Max(codec.Info.Width, codec.Info.Height));

        using var decoded = Decode(codec, scale);
        if (decoded == null)
        {
            return Failure("The photo is damaged or incomplete.");
        }

        var width = Math.Max(1, (int)MathF.Round(codec.Info.Width * scale));
        var height = Math.Max(1, (int)MathF.Round(codec.Info.Height * scale));

        return new ImageResult(EncodeUpright(decoded, width, height, codec.EncodedOrigin), null);
    }

    private static ImageResult Failure(string error) => new(null, error);

    private static SKBitmap? Decode(SKCodec codec, float scale)
    {
        var size = codec.GetScaledDimensions(MathF.Ceiling(scale * 8) / 8);

        using var srgb = SKColorSpace.CreateSrgb();
        var bitmap = new SKBitmap(
            new SKImageInfo(size.Width, size.Height, SKColorType.Rgba8888, SKAlphaType.Premul, srgb));

        if (codec.GetPixels(bitmap.Info, bitmap.GetPixels()) == SKCodecResult.Success)
        {
            return bitmap;
        }

        bitmap.Dispose();
        return null;
    }

    private static byte[] EncodeUpright(SKBitmap bitmap, int width, int height, SKEncodedOrigin origin)
    {
        var isSideways = origin is SKEncodedOrigin.RightTop or SKEncodedOrigin.LeftBottom;

        using var srgb = SKColorSpace.CreateSrgb();
        var info = new SKImageInfo(
            isSideways ? height : width,
            isSideways ? width : height,
            SKColorType.Rgba8888,
            SKAlphaType.Premul,
            srgb);

        using var surface = SKSurface.Create(info)
            ?? throw new InvalidOperationException("Could not create a surface for the image.");
        using var source = SKImage.FromBitmap(bitmap);

        surface.Canvas.Clear(SKColors.White);
        Rotate(surface.Canvas, origin, width, height);
        surface.Canvas.DrawImage(
            source,
            new SKRect(0, 0, width, height),
            new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.Linear));

        using var result = surface.Snapshot();
        using var jpeg = result.Encode(SKEncodedImageFormat.Jpeg, JpegQuality)
            ?? throw new InvalidOperationException("Could not encode the image.");

        return jpeg.ToArray();
    }

    private static void Rotate(SKCanvas canvas, SKEncodedOrigin origin, int width, int height)
    {
        switch (origin)
        {
            case SKEncodedOrigin.RightTop:
                canvas.Translate(height, 0);
                canvas.RotateDegrees(90);
                break;
            case SKEncodedOrigin.BottomRight:
                canvas.Translate(width, height);
                canvas.RotateDegrees(180);
                break;
            case SKEncodedOrigin.LeftBottom:
                canvas.Translate(0, width);
                canvas.RotateDegrees(270);
                break;
        }
    }
}
