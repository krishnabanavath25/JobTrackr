using JobTrackr.Domain.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace JobTrackr.Domain.Entities
{
    public class Contact : BaseEntity
    {
        public int JobApplicationId { get; set; }
        public JobApplication JobApplication { get; set; } = null!;
        public string Name { get; set; } = string.Empty;
        public string? Designation { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
    }
}
