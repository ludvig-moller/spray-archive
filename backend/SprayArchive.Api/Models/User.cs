using Microsoft.AspNetCore.Identity;

namespace SprayArchive.Api.Models;

public class User : IdentityUser<Guid>
{
    public DateTime CreatedAt { get; set; }

    public ICollection<Graffiti> Graffiti { get; set; } = new List<Graffiti>();
    public ICollection<Comment> Comments { get; set; } = new List<Comment>();
    public ICollection<Like> Likes { get; set; } = new List<Like>();
}
