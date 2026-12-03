using JobTrackr.Application.Common;
using JobTrackr.Application.DTOs.Applications;
using JobTrackr.Application.Interfaces;
using JobTrackr.Domain.Entities;
using JobTrackr.Domain.Enums;
using JobTrackr.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace JobTrackr.Infrastructure.Services;

public class JobApplicationService : IJobApplicationService
{
    private readonly AppDbContext _db;
    private readonly ICurrentUser _user;

    public JobApplicationService(AppDbContext db, ICurrentUser user)
    {
        _db = db;
        _user = user;
    }

    public async Task<PagedResult<ApplicationListItemDto>> GetPagedAsync(ApplicationQuery q)
    {
        var query = _db.JobApplications
            .AsNoTracking()
            .Where(j => j.UserId == _user.UserId);

        if (q.Status.HasValue)
            query = query.Where(j => j.Status == q.Status.Value);

        if (!string.IsNullOrWhiteSpace(q.Search))
        {
            var term = q.Search.Trim();
            query = query.Where(j => j.Title.Contains(term) || j.Company.Name.Contains(term));
        }

        var page = Math.Max(q.Page, 1);
        var size = Math.Clamp(q.PageSize, 1, 100);
        var total = await query.CountAsync();

        var items = await query
            .OrderByDescending(j => j.CreatedAt)
            .Skip((page - 1) * size)
            .Take(size)
            .Select(j => new ApplicationListItemDto(
                j.Id, j.CompanyId, j.Company.Name, j.Title, j.Location,
                j.WorkMode, j.Status, j.AppliedOn, j.CreatedAt))
            .ToListAsync();

        return new PagedResult<ApplicationListItemDto>(items, total, page, size);
    }

    public async Task<ApplicationDetailDto?> GetByIdAsync(int id)
    {
        var job = await _db.JobApplications
            .AsNoTracking()
            .Include(j => j.Company)
            .Include(j => j.StatusHistory)
            .FirstOrDefaultAsync(j => j.Id == id && j.UserId == _user.UserId);

        return job is null ? null : ToDetail(job);
    }

    public async Task<ApplicationDetailDto> CreateAsync(CreateApplicationRequest r)
    {
        await EnsureResumeBelongsToUserAsync(r.ResumeId);
        var company = await GetOrCreateCompanyAsync(r.CompanyName);

        DateTime? appliedOn = r.AppliedOn;
        if (appliedOn is null && r.Status == ApplicationStatus.Applied)
            appliedOn = DateTime.UtcNow;

        var job = new JobApplication
        {
            UserId = _user.UserId,
            Company = company,
            ResumeId = r.ResumeId,
            Title = r.Title.Trim(),
            JobUrl = r.JobUrl,
            Location = r.Location,
            WorkMode = r.WorkMode,
            SalaryMin = r.SalaryMin,
            SalaryMax = r.SalaryMax,
            Source = r.Source,
            JobDescription = r.JobDescription,
            Status = r.Status,
            AppliedOn = appliedOn,
            Notes = r.Notes
        };
        job.StatusHistory.Add(new ApplicationStatusHistory { FromStatus = null, ToStatus = r.Status });

        _db.JobApplications.Add(job);
        await _db.SaveChangesAsync();   // one transaction: company + job + history

        return ToDetail(job);
    }

    public async Task<ApplicationDetailDto?> UpdateAsync(int id, UpdateApplicationRequest r)
    {
        var job = await _db.JobApplications
            .Include(j => j.Company)
            .Include(j => j.StatusHistory)
            .FirstOrDefaultAsync(j => j.Id == id && j.UserId == _user.UserId);
        if (job is null) return null;

        await EnsureResumeBelongsToUserAsync(r.ResumeId);

        job.Company = await GetOrCreateCompanyAsync(r.CompanyName);
        job.ResumeId = r.ResumeId;
        job.Title = r.Title.Trim();
        job.JobUrl = r.JobUrl;
        job.Location = r.Location;
        job.WorkMode = r.WorkMode;
        job.SalaryMin = r.SalaryMin;
        job.SalaryMax = r.SalaryMax;
        job.Source = r.Source;
        job.JobDescription = r.JobDescription;
        job.AppliedOn = r.AppliedOn;
        job.Notes = r.Notes;
        job.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return ToDetail(job);
    }

    public async Task<ApplicationDetailDto?> ChangeStatusAsync(int id, ChangeStatusRequest r)
    {
        var job = await _db.JobApplications
            .Include(j => j.Company)
            .Include(j => j.StatusHistory)
            .FirstOrDefaultAsync(j => j.Id == id && j.UserId == _user.UserId);
        if (job is null) return null;

        if (job.Status != r.Status)
        {
            job.StatusHistory.Add(new ApplicationStatusHistory
            {
                FromStatus = job.Status,
                ToStatus = r.Status
            });
            job.Status = r.Status;
            if (r.Status == ApplicationStatus.Applied && job.AppliedOn is null)
                job.AppliedOn = DateTime.UtcNow;
            job.UpdatedAt = DateTime.UtcNow;

            await _db.SaveChangesAsync();
        }

        return ToDetail(job);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var job = await _db.JobApplications
            .FirstOrDefaultAsync(j => j.Id == id && j.UserId == _user.UserId);
        if (job is null) return false;

        _db.JobApplications.Remove(job);   // history, interviews, contacts, matches cascade
        await _db.SaveChangesAsync();
        return true;
    }

    // ---------- helpers ----------

    private async Task<Company> GetOrCreateCompanyAsync(string companyName)
    {
        var name = companyName.Trim();
        var company = await _db.Companies
            .FirstOrDefaultAsync(c => c.UserId == _user.UserId && c.Name == name);

        if (company is null)
        {
            company = new Company { UserId = _user.UserId, Name = name };
            _db.Companies.Add(company);
        }
        return company;
    }

    private async Task EnsureResumeBelongsToUserAsync(int? resumeId)
    {
        if (resumeId is null) return;
        var exists = await _db.Resumes.AnyAsync(r => r.Id == resumeId && r.UserId == _user.UserId);
        if (!exists) throw new AppValidationException("Resume not found.");
    }
    public async Task<ApplicationSummaryDto> GetSummaryAsync()
    {
        // One SQL query: SELECT Status, COUNT(*) ... GROUP BY Status
        var counts = await _db.JobApplications
            .AsNoTracking()
            .Where(j => j.UserId == _user.UserId)
            .GroupBy(j => j.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync();

        // Statuses with no rows won't appear in GROUP BY, so fill them with 0
        var byStatus = Enum.GetValues<ApplicationStatus>()
            .ToDictionary(s => s, s => counts.FirstOrDefault(c => c.Status == s)?.Count ?? 0);

        var recent = await GetPagedAsync(new ApplicationQuery { Page = 1, PageSize = 5 });

        return new ApplicationSummaryDto(byStatus.Values.Sum(), byStatus, recent.Items);
    }
    private static ApplicationDetailDto ToDetail(JobApplication j) => new(
        j.Id, j.CompanyId, j.Company.Name, j.Title, j.JobUrl, j.Location,
        j.WorkMode, j.SalaryMin, j.SalaryMax, j.Source, j.JobDescription,
        j.Status, j.AppliedOn, j.Notes, j.ResumeId, j.CreatedAt, j.UpdatedAt,
        j.StatusHistory
            .OrderBy(h => h.CreatedAt)
            .Select(h => new StatusHistoryDto(h.FromStatus, h.ToStatus, h.CreatedAt))
            .ToList());





}