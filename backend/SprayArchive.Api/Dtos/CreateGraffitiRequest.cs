using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;

namespace SprayArchive.Api.Dtos;

public class CreateGraffitiRequest
{
    [FromForm(Name = "photo"), Required]
    public IFormFile? Photo { get; init; }

    [FromForm(Name = "latitude"), Required, Range(-90.0, 90.0)]
    public double? Latitude { get; init; }

    [FromForm(Name = "longitude"), Required, Range(-180.0, 180.0)]
    public double? Longitude { get; init; }

    [FromForm(Name = "tag"), StringLength(20)]
    public string? Tag { get; init; }

    [FromForm(Name = "description"), StringLength(1000)]
    public string? Description { get; init; }

    [FromForm(Name = "photographedAt")]
    public DateOnly? PhotographedAt { get; init; }
}
