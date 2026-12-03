using System.ComponentModel.DataAnnotations;
using JobTrackr.Domain.Enums;

namespace JobTrackr.Application.DTOs.Applications;

public abstract class ApplicationRequestBase : IValidatableObject
{
    [Required, MaxLength(200)] public string CompanyName { get; set; } = string.Empty;
    [Required, MaxLength(200)] public string Title { get; set; } = string.Empty;
    [MaxLength(1000)] public string? JobUrl { get; set; }
    [MaxLength(200)] public string? Location { get; set; }
    public WorkMode WorkMode { get; set; } = WorkMode.Onsite;
    [Range(0, 1_000_000_000)] public decimal? SalaryMin { get; set; }
    [Range(0, 1_000_000_000)] public decimal? SalaryMax { get; set; }
    [MaxLength(100)] public string? Source { get; set; }
    public string? JobDescription { get; set; }
    public DateTime? AppliedOn { get; set; }
    public string? Notes { get; set; }
    [Range(1, int.MaxValue)] public int? ResumeId { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext context)
    {
        if (SalaryMin.HasValue && SalaryMax.HasValue && SalaryMax < SalaryMin)
            yield return new ValidationResult(
                "SalaryMax cannot be less than SalaryMin.", new[] { nameof(SalaryMax) });
    }
}

public class CreateApplicationRequest : ApplicationRequestBase
{
    public ApplicationStatus Status { get; set; } = ApplicationStatus.Wishlist;
}

public class UpdateApplicationRequest : ApplicationRequestBase { }

public class ChangeStatusRequest
{
    [Required] public ApplicationStatus Status { get; set; }
}

public class ApplicationQuery
{
    public ApplicationStatus? Status { get; set; }
    public string? Search { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}

public record ApplicationListItemDto(
    int Id, int CompanyId, string CompanyName, string Title, string? Location,
    WorkMode WorkMode, ApplicationStatus Status, DateTime? AppliedOn, DateTime CreatedAt);

public record StatusHistoryDto(ApplicationStatus? FromStatus, ApplicationStatus ToStatus, DateTime ChangedAt);

public record ApplicationDetailDto(
    int Id, int CompanyId, string CompanyName, string Title, string? JobUrl, string? Location,
    WorkMode WorkMode, decimal? SalaryMin, decimal? SalaryMax, string? Source,
    string? JobDescription, ApplicationStatus Status, DateTime? AppliedOn, string? Notes,
    int? ResumeId, DateTime CreatedAt, DateTime? UpdatedAt,
    IReadOnlyList<StatusHistoryDto> History);
public record ApplicationSummaryDto(
    int Total,
    Dictionary<ApplicationStatus, int> ByStatus,
    IReadOnlyList<ApplicationListItemDto> Recent);