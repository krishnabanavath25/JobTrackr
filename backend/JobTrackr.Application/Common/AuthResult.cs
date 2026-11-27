using JobTrackr.Application.DTOs.Auth;

namespace JobTrackr.Application.Common;

public class AuthResult
{
    public bool Success { get; init; }
    public AuthResponse? Response { get; init; }
    public IReadOnlyList<string> Errors { get; init; } = Array.Empty<string>();

    public static AuthResult Ok(AuthResponse response) => new() { Success = true, Response = response };
    public static AuthResult Fail(params string[] errors) => new() { Errors = errors };
}
