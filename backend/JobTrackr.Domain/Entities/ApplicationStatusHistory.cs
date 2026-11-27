using JobTrackr.Domain.Common;
using JobTrackr.Domain.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace JobTrackr.Domain.Entities
{
    public class ApplicationStatusHistory : BaseEntity
    {
        public int JobApplicationId { get; set; }
        public JobApplication JobApplication { get; set; } = null!;
        public ApplicationStatus? FromStatus { get; set; }
        public ApplicationStatus ToStatus { get; set; }
    }
}
