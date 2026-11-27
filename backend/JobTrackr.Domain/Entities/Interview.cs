using JobTrackr.Domain.Common;
using JobTrackr.Domain.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace JobTrackr.Domain.Entities
{
    public class Interview : BaseEntity
    {
        public int JobApplicationId { get; set; }
        public JobApplication JobApplication { get; set; } = null!;
        public int Round { get; set; } = 1;
        public InterviewType Type { get; set; }
        public DateTime ScheduledAt { get; set; }
        public string? LocationOrLink { get; set; }
        public InterviewOutcome Outcome { get; set; } = InterviewOutcome.Pending;
        public string? Notes { get; set; }
    }
}
