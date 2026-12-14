using Microsoft.EntityFrameworkCore.Migrations;
using NetTopologySuite.Geometries;

#nullable disable

namespace SprayArchive.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class ChangeLocationToGeometry : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "ALTER TABLE graffiti ALTER COLUMN location TYPE geometry(Point, 4326) USING location::geometry;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "ALTER TABLE graffiti ALTER COLUMN location TYPE geography(Point, 4326) USING location::geography;");
        }
    }
}
