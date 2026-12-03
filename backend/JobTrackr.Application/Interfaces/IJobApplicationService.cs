using JobTrackr.Application.Common;
using JobTrackr.Application.DTOs.Applications;

namespace JobTrackr.Application.Interfaces;

public interface IJobApplicationService
{
    Task<PagedResult<ApplicationListItemDto>> GetPagedAsync(ApplicationQuery query);
    Task<ApplicationDetailDto?> GetByIdAsync(int id);
    Task<ApplicationDetailDto> CreateAsync(CreateApplicationRequest request);
    Task<ApplicationDetailDto?> UpdateAsync(int id, UpdateApplicationRequest request);
    Task<ApplicationDetailDto?> ChangeStatusAsync(int id, ChangeStatusRequest request);
    Task<ApplicationSummaryDto> GetSummaryAsync();
    Task<bool> DeleteAsync(int id);
}