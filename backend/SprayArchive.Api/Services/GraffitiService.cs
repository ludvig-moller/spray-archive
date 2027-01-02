using Microsoft.EntityFrameworkCore;
using NetTopologySuite;
using NetTopologySuite.Geometries;
using SprayArchive.Api.Data;
using SprayArchive.Api.Dtos;
using SprayArchive.Api.Models;

namespace SprayArchive.Api.Services;

public class GraffitiService(
    AppDbContext db,
    IImageProcessor imageProcessor,
    IImageStorage imageStorage) : IGraffitiService
{
    private static readonly GeometryFactory _geometryFactory =
        NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326);

    private const int WebMercator = 3857;
    private const double WorldSize = 40_075_016.68;
    private const double MaxMercatorLatitude = 85.05;

    private const int CellsPerTile = 4;

    public async Task<GraffitiMapResponse> GetInBoundsAsync(
        BoundingBox bounds, string? tag, int? zoom, CancellationToken cancellationToken)
    {
        var envelope = _geometryFactory.ToGeometry(
            new Envelope(bounds.West, bounds.East, bounds.South, bounds.North));

        var query = db.Graffiti.Where(g => g.Location.Intersects(envelope));

        var normalizedTag = NormalizeTag(tag);
        if (normalizedTag != null)
        {
            query = query.Where(g => g.Tag == normalizedTag);
        }

        return zoom == null
            ? await GetSeparateAsync(query, cancellationToken)
            : await GetGroupedAsync(query, zoom.Value, cancellationToken);
    }

    private static async Task<GraffitiMapResponse> GetSeparateAsync(
        IQueryable<Graffiti> query, CancellationToken cancellationToken)
    {
        var items = await query
            .Select(g => new GraffitiMarkerDto(g.Id, g.Location.Y, g.Location.X, g.Tag))
            .ToListAsync(cancellationToken);

        return new GraffitiMapResponse(items, []);
    }

    private static async Task<GraffitiMapResponse> GetGroupedAsync(
        IQueryable<Graffiti> query, int zoom, CancellationToken cancellationToken)
    {
        var cellSize = WorldSize / (CellsPerTile * Math.Pow(2, zoom));

        var cells = await query
            .Where(g => g.Location.Y >= -MaxMercatorLatitude && g.Location.Y <= MaxMercatorLatitude)
            .Select(g => new
            {
                g.Id,
                g.Tag,
                g.Location,
                OnMap = EF.Functions.Transform(g.Location, WebMercator),
            })
            .GroupBy(g => new
            {
                Column = Math.Floor(g.OnMap.X / cellSize),
                Row = Math.Floor(g.OnMap.Y / cellSize),
            })
            .Select(cell => new
            {
                Count = cell.Count(),
                Latitude = cell.Average(g => g.Location.Y),
                Longitude = cell.Average(g => g.Location.X),
                Id = cell.Min(g => g.Id.ToString()),
                Tag = cell.Min(g => g.Tag),
            })
            .ToListAsync(cancellationToken);

        return new GraffitiMapResponse(
            cells.Where(c => c.Count == 1)
                .Select(c => new GraffitiMarkerDto(Guid.Parse(c.Id!), c.Latitude, c.Longitude, c.Tag))
                .ToList(),
            cells.Where(c => c.Count > 1)
                .Select(c => new GraffitiClusterDto(c.Latitude, c.Longitude, c.Count))
                .ToList());
    }

    public Task<GraffitiDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        db.Graffiti
            .Where(g => g.Id == id)
            .Select(g => new GraffitiDto(
                g.Id,
                g.ImageUrl,
                g.Location.Y,
                g.Location.X,
                g.Tag,
                g.Description,
                g.PhotographedAt,
                g.CreatedAt,
                g.User.UserName!,
                g.Likes.Count))
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<CreateGraffitiResult> CreateAsync(
        CreateGraffitiRequest request, CurrentUserDto user, CancellationToken cancellationToken)
    {
        if (request.PhotographedAt > DateOnly.FromDateTime(DateTime.UtcNow).AddDays(1))
        {
            return new CreateGraffitiResult(
                null, [new FieldError("photographedAt", "The date can't be in the future.")]);
        }

        await using var photo = request.Photo!.OpenReadStream();
        var image = await imageProcessor.ProcessAsync(photo, cancellationToken);
        if (image.Jpeg == null)
        {
            return new CreateGraffitiResult(null, [new FieldError("photo", image.Error!)]);
        }

        var graffiti = new Graffiti
        {
            UserId = user.Id,
            ImageUrl = await imageStorage.SaveAsync(image.Jpeg),
            Tag = NormalizeTag(request.Tag),
            Description = TrimToNull(request.Description),
            Location = _geometryFactory.CreatePoint(
                new Coordinate(request.Longitude!.Value, request.Latitude!.Value)),
            PhotographedAt = request.PhotographedAt,
        };

        try
        {
            db.Graffiti.Add(graffiti);
            await db.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            imageStorage.Delete(graffiti.ImageUrl);
            throw;
        }

        return new CreateGraffitiResult(ToDto(graffiti, user.Username), []);
    }

    private static string? NormalizeTag(string? tag) => TrimToNull(tag)?.ToUpperInvariant();

    private static string? TrimToNull(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static GraffitiDto ToDto(Graffiti graffiti, string username) => new(
        graffiti.Id,
        graffiti.ImageUrl,
        graffiti.Location.Y,
        graffiti.Location.X,
        graffiti.Tag,
        graffiti.Description,
        graffiti.PhotographedAt,
        graffiti.CreatedAt,
        username,
        LikeCount: 0);
}
