namespace JobTrackr.Application.Interfaces;

public interface ICurrentUser
{
    Guid UserId { get; }
}
