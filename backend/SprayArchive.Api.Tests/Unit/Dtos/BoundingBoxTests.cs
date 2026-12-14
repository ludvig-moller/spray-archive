using SprayArchive.Api.Dtos;

namespace SprayArchive.Api.Tests.Unit.Dtos;

public class BoundingBoxTests
{
    [Fact]
    public void TryParse_ValidString_ReturnsBoundingBox()
    {
        var success = BoundingBox.TryParse("17.9,59.2,18.2,59.4", null, out var result);

        Assert.True(success);
        Assert.Equal(new BoundingBox(17.9, 59.2, 18.2, 59.4), result);
    }

    [Fact]
    public void TryParse_SpacesAroundValues_ReturnsBoundingBox()
    {
        var success = BoundingBox.TryParse("17.9 ,59.2 ,18.2, 59.4", null, out var result);

        Assert.True(success);
        Assert.Equal(new BoundingBox(17.9, 59.2, 18.2, 59.4), result);
    }

    [Fact]
    public void TryParse_LongitudeOutsideWorld_ClampsLongitude()
    {
        var success = BoundingBox.TryParse("-250,-60,250,60", null, out var result);

        Assert.True(success);
        Assert.Equal(new BoundingBox(-180, -60, 180, 60), result);
    }

    [Fact]
    public void TryParse_BoxInsideWorldCopy_ClampsBothEnds()
    {
        var success = BoundingBox.TryParse("-200,50,-190,60", null, out var result);

        Assert.True(success);
        Assert.Equal(new BoundingBox(-180, 50, -180, 60), result);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("    ")]
    [InlineData("17.9,59.2,18.2")] // too few values
    [InlineData("17.9,59.2,18.2,59.4,1")] // too many values
    [InlineData("17.9,abc,18.2,59.4")] // not a number
    [InlineData("17,9;59,2;18,2;59,4")] // decimal comma
    [InlineData("NaN,59.2,18.2,59.4")]
    [InlineData("17.9,59.2,Infinity,59.4")]
    [InlineData("17.9,-91,18.2,59.4")] // south below -90
    [InlineData("17.9,59.2,18.2,91")] // north above 90
    [InlineData("17.9,59.4,18.2,59.2")] // south > north
    [InlineData("18.2,59.2,17.9,59.4")] // west > east
    public void TryParse_InvalidString_ReturnsFalse(string? input)
    {
        var success = BoundingBox.TryParse(input, null, out var result);

        Assert.False(success);
        Assert.Null(result);
    }

    [Fact]
    public void Parse_InvalidString_ThrowsFormatException()
    {
        Assert.Throws<FormatException>(() => BoundingBox.Parse("invalid", null));
    }
}
