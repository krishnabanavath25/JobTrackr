using JobTrackr.Domain.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace JobTrackr.Domain.Entities
{
    public class MatchResult : BaseEntity
    {
        public int JobApplicationId { get; set; }
        public JobApplication JobApplication { get; set; } = null!;
        public int ResumeId { get; set; }
        public Resume Resume { get; set; } = null!;
        public int Score { get; set; }                       // 0-100
        public string MatchedSkillsJson { get; set; } = "[]";
        public string MissingSkillsJson { get; set; } = "[]";
        public string Suggestions { get; set; } = string.Empty;
        public string ModelUsed { get; set; } = string.Empty;
    }
}
