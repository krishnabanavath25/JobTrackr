namespace JobTrackr.Application.Common;

public class AppValidationException : Exception
{
    public AppValidationException(string message) : base(message) { }
}