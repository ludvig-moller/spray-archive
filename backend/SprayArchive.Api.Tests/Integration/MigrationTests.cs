using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SprayArchive.Api.Data;

namespace SprayArchive.Api.Tests;

public class MigrationTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Startup_AppliesAllMigrations()
    {
        // Accessing Services starts the app, which migrates the database in Program.cs
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var pending = await db.Database.GetPendingMigrationsAsync(TestContext.Current.CancellationToken);

        Assert.Empty(pending);
    }
}
