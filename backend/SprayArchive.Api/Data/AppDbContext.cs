using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using SprayArchive.Api.Models;

namespace SprayArchive.Api.Data;

public class AppDbContext(IConfiguration configuration) : IdentityUserContext<User, Guid>
{
    public DbSet<Graffiti> Graffiti => Set<Graffiti>();
    public DbSet<Comment> Comments => Set<Comment>();
    public DbSet<Like> Likes => Set<Like>();

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
    {
        var connectionString = configuration.GetConnectionString("Default")
            ?? throw new InvalidOperationException("Connection string 'Default' is missing.");

        optionsBuilder
            .UseNpgsql(connectionString, npgsql => npgsql.UseNetTopologySuite())
            .UseSnakeCaseNamingConvention();
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.HasPostgresExtension("postgis");

        modelBuilder.Entity<User>(user =>
        {
            user.ToTable("users");

            user.Property(u => u.UserName).HasMaxLength(50).IsRequired();
            user.Property(u => u.NormalizedUserName).HasMaxLength(50);
            user.Property(u => u.Email).HasMaxLength(256).IsRequired();
            user.Property(u => u.CreatedAt).HasDefaultValueSql("now()");

            user.HasIndex(u => u.NormalizedUserName)
                .HasDatabaseName("ix_users_normalized_user_name")
                .IsUnique();
            user.HasIndex(u => u.NormalizedEmail)
                .HasDatabaseName("ix_users_normalized_email")
                .IsUnique();
        });

        modelBuilder.Entity<IdentityUserClaim<Guid>>().ToTable("user_claims");
        modelBuilder.Entity<IdentityUserLogin<Guid>>().ToTable("user_logins");
        modelBuilder.Entity<IdentityUserToken<Guid>>().ToTable("user_tokens");

        modelBuilder.Entity<Graffiti>(graffiti =>
        {
            graffiti.Property(g => g.ImageUrl).HasMaxLength(500);
            graffiti.Property(g => g.Tag).HasMaxLength(20);
            graffiti.Property(g => g.Location).HasColumnType("geometry (point, 4326)");
            graffiti.Property(g => g.CreatedAt).HasDefaultValueSql("now()");

            graffiti.HasIndex(g => g.Location).HasMethod("gist");
            graffiti.HasIndex(g => g.Tag);

            graffiti.HasOne(g => g.User)
                .WithMany(u => u.Graffiti)
                .HasForeignKey(g => g.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Comment>(comment =>
        {
            comment.Property(c => c.Content).HasMaxLength(1000);
            comment.Property(c => c.CreatedAt).HasDefaultValueSql("now()");

            comment.HasOne(c => c.User)
                .WithMany(u => u.Comments)
                .HasForeignKey(c => c.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            comment.HasOne(c => c.Graffiti)
                .WithMany(g => g.Comments)
                .HasForeignKey(c => c.GraffitiId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Like>(like =>
        {
            like.HasKey(l => new { l.UserId, l.GraffitiId });
            like.Property(l => l.CreatedAt).HasDefaultValueSql("now()");

            like.HasOne(l => l.User)
                .WithMany(u => u.Likes)
                .HasForeignKey(l => l.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            like.HasOne(l => l.Graffiti)
                .WithMany(g => g.Likes)
                .HasForeignKey(l => l.GraffitiId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
