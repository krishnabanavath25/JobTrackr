using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace JobTrackr.Domain.Enums
{
    public enum ApplicationStatus { Wishlist, Applied, Interview, Offer, Rejected }
    public enum WorkMode { Onsite, Hybrid, Remote }
    public enum InterviewType { HR, Technical, Managerial, Final }
    public enum InterviewOutcome { Pending, Passed, Failed }
    public static class Roles
    {
        public const string Admin = "Admin";
        public const string User = "User";
    }
}
