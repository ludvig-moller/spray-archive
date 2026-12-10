namespace SprayArchive.Api.Models;

public class Comment
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid GraffitiId { get; set; }
    public string Content { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }

    public User User { get; set; } = null!;
    public Graffiti Graffiti { get; set; } = null!;
}
