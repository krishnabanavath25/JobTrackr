using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace JobTrackr.Infrastructure.Data;

/// <summary>
/// SQL Server's datetime2 carries no timezone, so EF Core materialises every
/// DateTime as <see cref="DateTimeKind.Unspecified"/>. System.Text.Json then writes
/// it without a trailing "Z", and browsers (correctly) parse that as *local* time —
/// silently shifting every timestamp by the client's UTC offset.
///
/// All timestamps in this domain are UTC, so normalise on the way in and out.
/// </summary>
internal sealed class UtcDateTimeConverter : ValueConverter<DateTime, DateTime>
{
    public UtcDateTimeConverter()
        : base(
            value => value.Kind == DateTimeKind.Utc ? value : value.ToUniversalTime(),
            value => DateTime.SpecifyKind(value, DateTimeKind.Utc))
    {
    }
}

internal sealed class NullableUtcDateTimeConverter : ValueConverter<DateTime?, DateTime?>
{
    public NullableUtcDateTimeConverter()
        : base(
            value => !value.HasValue
                ? value
                : value.Value.Kind == DateTimeKind.Utc
                    ? value
                    : value.Value.ToUniversalTime(),
            value => value.HasValue ? DateTime.SpecifyKind(value.Value, DateTimeKind.Utc) : value)
    {
    }
}
