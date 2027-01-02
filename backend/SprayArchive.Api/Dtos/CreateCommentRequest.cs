using System.ComponentModel.DataAnnotations;

namespace SprayArchive.Api.Dtos;

public class CreateCommentRequest
{
    [Required, StringLength(1000)]
    public string Content { get; init; } = string.Empty;
}
