namespace SprayArchive.Api.Dtos;

public record CommentDto(Guid Id, string Content, DateTime CreatedAt, string Username);
