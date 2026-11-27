using JobTrackr.Domain.Enums;
using JobTrackr.Infrastructure.Identity;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace JobTrackr.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = Roles.Admin)]
public class AdminController : ControllerBase
{
    [HttpGet("users")]
    public async Task<IActionResult> GetUsers([FromServices] UserManager<ApplicationUser> userManager)
    {
        var users = await userManager.Users
            .Select(u => new { u.Id, u.Email, u.FullName, u.CreatedAt })
            .ToListAsync();
        return Ok(users);
    }
}
