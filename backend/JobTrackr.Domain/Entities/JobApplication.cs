using JobTrackr.Domain.Common;
using JobTrackr.Domain.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace JobTrackr.Domain.Entities
{
    public class JobApplication : BaseEntity
    {
        public Guid UserId { get; set; }

        public int CompanyId { get; set; }
        public Company Company { get; set; } = null!;

        public int? ResumeId { get; set; }
        public Resume? Resume { get; set; }

        public string Title { get; set; } = string.Empty;
        public string? JobUrl { get; set; }
        public string? Location { get; set; }
        public WorkMode WorkMode { get; set; } = WorkMode.Onsite;
        public decimal? SalaryMin { get; set; }
        public decimal? SalaryMax { get; set; }
        public string? Source { get; set; }              // LinkedIn, Naukri, Referral...
        public string? JobDescription { get; set; }
        public ApplicationStatus Status { get; set; } = ApplicationStatus.Wishlist;
        public DateTime? AppliedOn { get; set; }
        public string? Notes { get; set; }

        public ICollection<ApplicationStatusHistory> StatusHistory { get; set; } = new List<ApplicationStatusHistory>();
        public ICollection<Interview> Interviews { get; set; } = new List<Interview>();
        public ICollection<Contact> Contacts { get; set; } = new List<Contact>();
        public ICollection<MatchResult> MatchResults { get; set; } = new List<MatchResult>();
    }
}
