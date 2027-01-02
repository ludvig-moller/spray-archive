using Microsoft.EntityFrameworkCore;
using SprayArchive.Api.Data;
using SprayArchive.Api.Dtos;

namespace SprayArchive.Api.Services;

public class LikeService(AppDbContext db) : ILikeService
{
    public Task<LikeDto?> GetAsync(Guid graffitiId, Guid userId, CancellationToken cancellationToken) =>
        db.Graffiti
            .Where(g => g.Id == graffitiId)
            .Select(g => new LikeDto(g.Likes.Any(l => l.UserId == userId), g.Likes.Count))
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<LikeDto?> LikeAsync(Guid graffitiId, Guid userId, CancellationToken cancellationToken)
    {
        await db.Database.ExecuteSqlAsync(
            $"""
            INSERT INTO likes (user_id, graffiti_id)
            SELECT {userId}, id FROM graffiti WHERE id = {graffitiId}
            ON CONFLICT DO NOTHING
            """,
            cancellationToken);

        return await GetAsync(graffitiId, userId, cancellationToken);
    }

    public async Task<LikeDto?> UnlikeAsync(Guid graffitiId, Guid userId, CancellationToken cancellationToken)
    {
        await db.Likes
            .Where(l => l.GraffitiId == graffitiId && l.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        return await GetAsync(graffitiId, userId, cancellationToken);
    }
}
