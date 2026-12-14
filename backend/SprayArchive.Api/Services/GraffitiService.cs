using Microsoft.EntityFrameworkCore;
using NetTopologySuite;
using NetTopologySuite.Geometries;
using SprayArchive.Api.Data;
using SprayArchive.Api.Dtos;

namespace SprayArchive.Api.Services;

public class GraffitiService(AppDbContext db) : IGraffitiService
{
    private static readonly GeometryFactory _geometryFactory =
        NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326);

    public async Task<GraffitiMapResponse> GetInBoundsAsync(
        BoundingBox bounds, string? tag, CancellationToken cancellationToken)
    {
        var envelope = _geometryFactory.ToGeometry(
            new Envelope(bounds.West, bounds.East, bounds.South, bounds.North));

        var query = db.Graffiti.Where(g => g.Location.Intersects(envelope));

        if (!string.IsNullOrWhiteSpace(tag))
        {
            query = query.Where(g => g.Tag == tag);
        }

        var items = await query
            .Select(g => new GraffitiMarkerDto(g.Id, g.Location.Y, g.Location.X, g.Tag))
            .ToListAsync(cancellationToken);

        return new GraffitiMapResponse(items);
    }
}
