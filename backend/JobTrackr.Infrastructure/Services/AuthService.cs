using JobTrackr.Application.Common;
using JobTrackr.Application.DTOs.Auth;
using JobTrackr.Application.Interfaces;
using JobTrackr.Application.Settings;
using JobTrackr.Domain.Entities;
using JobTrackr.Domain.Enums;
using JobTrackr.Infrastructure.Data;
using JobTrackr.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using System.Data;

namespace JobTrackr.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _users;
    private readonly AppDbContext _db;
    private readonly ITokenService _tokens;
    private readonly JwtSettings _jwt;

    public AuthService(UserManager<ApplicationUser> users, AppDbContext db,
        ITokenService tokens, IOptions<JwtSettings> jwt)
    {
        _users = users;
        _db = db;
        _tokens = tokens;
        _jwt = jwt.Value;
    }

    public async Task<AuthResult> RegisterAsync(RegisterRequest request)
    {
        if (await _users.FindByEmailAsync(request.Email) is not null)
            return AuthResult.Fail("This email is already registered.");

        var user = new ApplicationUser
        {
            FullName = request.FullName,
            Email = request.Email,
            UserName = request.Email
        };

        var created = await _users.CreateAsync(user, request.Password);
        if (!created.Succeeded)
            return AuthResult.Fail(created.Errors.Select(e => e.Description).ToArray());

        await _users.AddToRoleAsync(user, Roles.User);   // everyone starts as a normal User
        return await IssueTokensAsync(user);
    }

    public async Task<AuthResult> LoginAsync(LoginRequest request)
    {
        var user = await _users.FindByEmailAsync(request.Email);
        if (user is null)
            return AuthResult.Fail("Invalid email or password.");

        if (await _users.IsLockedOutAsync(user))
            return AuthResult.Fail("Too many failed attempts. Try again in a few minutes.");

        if (!await _users.CheckPasswordAsync(user, request.Password))
        {
            await _users.AccessFailedAsync(user);
            return AuthResult.Fail("Invalid email or password.");
        }

        await _users.ResetAccessFailedCountAsync(user);
        return await IssueTokensAsync(user);
    }

    public async Task<AuthResult> RefreshAsync(string refreshToken)
    {
        var stored = await _db.RefreshTokens.FirstOrDefaultAsync(t => t.Token == refreshToken);
        if (stored is null || !stored.IsActive)
            return AuthResult.Fail("Invalid or expired refresh token.");

        var user = await _users.FindByIdAsync(stored.UserId.ToString());
        if (user is null)
            return AuthResult.Fail("User no longer exists.");

        stored.RevokedAt = DateTime.UtcNow;   // rotation: the old token can never be used again
        return await IssueTokensAsync(user);  // saves the revoke and the new token together
    }

    public async Task LogoutAsync(string refreshToken)
    {
        var stored = await _db.RefreshTokens.FirstOrDefaultAsync(t => t.Token == refreshToken);
        if (stored is not null && stored.IsActive)
        {
            stored.RevokedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
        }
    }

    private async Task<AuthResult> IssueTokensAsync(ApplicationUser user)
    {
        var roles = await _users.GetRolesAsync(user);
        var (accessToken, expiresAt) = _tokens.CreateAccessToken(user, roles);

        var refresh = new RefreshToken
        {
            UserId = user.Id,
            Token = _tokens.CreateRefreshToken(),
            ExpiresAt = DateTime.UtcNow.AddDays(_jwt.RefreshTokenDays)
        };
        _db.RefreshTokens.Add(refresh);
        await _db.SaveChangesAsync();

        return AuthResult.Ok(new AuthResponse(
            accessToken, refresh.Token, expiresAt, user.Email!, user.FullName, roles.ToArray()));
    }
}