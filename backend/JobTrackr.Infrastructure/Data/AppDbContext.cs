using JobTrackr.Domain.Entities;
using JobTrackr.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace JobTrackr.Infrastructure.Data;

public class AppDbContext : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Company> Companies => Set<Company>();
    public DbSet<Resume> Resumes => Set<Resume>();
    public DbSet<JobApplication> JobApplications => Set<JobApplication>();
    public DbSet<ApplicationStatusHistory> ApplicationStatusHistory => Set<ApplicationStatusHistory>();
    public DbSet<Interview> Interviews => Set<Interview>();
    public DbSet<Contact> Contacts => Set<Contact>();
    public DbSet<MatchResult> MatchResults => Set<MatchResult>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    protected override void ConfigureConventions(ModelConfigurationBuilder b)
    {
        base.ConfigureConventions(b);

        // Keep every DateTime UTC end-to-end; see UtcDateTimeConverter.
        b.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
        b.Properties<DateTime?>().HaveConversion<NullableUtcDateTimeConverter>();
    }
   
    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);   // required for Identity tables

        b.Entity<Company>(e =>
        {
            e.Property(x => x.Name).HasMaxLength(200).IsRequired();
            e.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.UserId);
            e.HasIndex(x => new { x.UserId, x.Name }).IsUnique();
        });

        b.Entity<Resume>(e =>
        {
            e.Property(x => x.Title).HasMaxLength(200).IsRequired();
            e.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.UserId);
        });

        b.Entity<JobApplication>(e =>
        {
            e.Property(x => x.Title).HasMaxLength(200).IsRequired();
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(30);
            e.Property(x => x.WorkMode).HasConversion<string>().HasMaxLength(30);
            e.Property(x => x.SalaryMin).HasPrecision(18, 2);
            e.Property(x => x.SalaryMax).HasPrecision(18, 2);

            e.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.UserId);

            // NoAction avoids SQL Server "multiple cascade paths" errors
            e.HasOne(x => x.Company).WithMany(c => c.Applications)
             .HasForeignKey(x => x.CompanyId).OnDelete(DeleteBehavior.NoAction);
            e.HasOne(x => x.Resume).WithMany()
             .HasForeignKey(x => x.ResumeId).OnDelete(DeleteBehavior.NoAction);

            e.HasIndex(x => new { x.UserId, x.Status });
        });

        b.Entity<ApplicationStatusHistory>(e =>
        {
            e.Property(x => x.FromStatus).HasConversion<string>().HasMaxLength(30);
            e.Property(x => x.ToStatus).HasConversion<string>().HasMaxLength(30);
            e.HasOne(x => x.JobApplication).WithMany(j => j.StatusHistory)
             .HasForeignKey(x => x.JobApplicationId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<Interview>(e =>
        {
            e.Property(x => x.Type).HasConversion<string>().HasMaxLength(30);
            e.Property(x => x.Outcome).HasConversion<string>().HasMaxLength(30);
            e.HasOne(x => x.JobApplication).WithMany(j => j.Interviews)
             .HasForeignKey(x => x.JobApplicationId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<Contact>(e =>
        {
            e.Property(x => x.Name).HasMaxLength(150).IsRequired();
            e.HasOne(x => x.JobApplication).WithMany(j => j.Contacts)
             .HasForeignKey(x => x.JobApplicationId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<MatchResult>(e =>
        {
            e.HasOne(x => x.JobApplication).WithMany(j => j.MatchResults)
             .HasForeignKey(x => x.JobApplicationId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Resume).WithMany()
             .HasForeignKey(x => x.ResumeId).OnDelete(DeleteBehavior.NoAction);
        });

        b.Entity<RefreshToken>(e =>
        {
            e.Ignore(x => x.IsActive);
            e.HasIndex(x => x.Token).IsUnique();
            e.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.UserId);
        });
    }
}