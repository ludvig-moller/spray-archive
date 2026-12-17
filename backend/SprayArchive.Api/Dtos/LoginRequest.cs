using System.ComponentModel.DataAnnotations;

namespace SprayArchive.Api.Dtos;

public class LoginRequest
{
    [Required, StringLength(256)]
    public string UsernameOrEmail { get; init; } = string.Empty;

    [Required, StringLength(128)]
    public string Password { get; init; } = string.Empty;
}
