using System.Diagnostics.CodeAnalysis;
using System.Globalization;

namespace SprayArchive.Api.Dtos;

public record BoundingBox(double West, double South, double East, double North) : IParsable<BoundingBox>
{
    public static BoundingBox Parse(string s, IFormatProvider? provider) =>
        TryParse(s, provider, out var result)
            ? result
            : throw new FormatException("Bounds must be 'west,south,east,north'.");

    public static bool TryParse(
        [NotNullWhen(true)] string? s,
        IFormatProvider? provider,
        [MaybeNullWhen(false)] out BoundingBox result)
    {
        result = null;

        if (string.IsNullOrWhiteSpace(s))
        {
            return false;
        }

        var parts = s.Split(",");
        if (parts.Length != 4)
        {
            return false;
        }

        var values = new double[4];
        for (var i = 0; i < 4; i++)
        {
            if (!double.TryParse(parts[i], NumberStyles.Float, CultureInfo.InvariantCulture, out values[i])
                || !double.IsFinite(values[i]))
            {
                return false;
            }
        }

        var (west, south, east, north) = (values[0], values[1], values[2], values[3]);

        if (south < -90 || north > 90 || south > north || west > east)
        {
            return false;
        }

        result = new BoundingBox(Math.Clamp(west, -180, 180), south, Math.Clamp(east, -180, 180), north);
        return true;
    }
}
