using Xunit;

namespace MyPackage.Tests;

/// <summary>
/// Tests for the PackageInfo class.
/// </summary>
public class PackageInfoTests
{
    /// <summary>
    /// Verifies that the package reports a nonempty version.
    /// </summary>
    [Fact]
    public void Version_IsNotEmpty()
    {
        var version = PackageInfo.Version;

        Assert.NotEmpty(version);
    }

    /// <summary>
    /// Verifies that the version starts with numeric major, minor, and patch components.
    /// </summary>
    [Fact]
    public void Version_MatchesExpectedFormat()
    {
        var version = PackageInfo.Version;

        // Version should match semantic versioning format
        Assert.Matches(@"^\d+\.\d+\.\d+", version);
    }
}
