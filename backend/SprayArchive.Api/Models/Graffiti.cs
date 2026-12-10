using NetTopologySuite.Geometries;

namespace SprayArchive.Api.Models;

public class Graffiti
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public string? Tag { get; set; }
    public string? Description { get; set; }
    public Point Location { get; set; } = null!;
    public DateOnly? PhotographedAt { get; set; }
    public DateTime CreatedAt { get; set; }

    public User User { get; set; } = null!;
    public ICollection<Comment> Comments { get; set; } = new List<Comment>();
    public ICollection<Like> Likes { get; set; } = new List<Like>();
}
