using System.ComponentModel.DataAnnotations;

namespace SprayArchive.Api.Services;

public class UploadsOptions
{
    public const string SectionName = "Uploads";

    [Required]
    public string Path { get; set; } = string.Empty;
}
