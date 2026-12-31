# csharp-ai-driven-development-pipeline-template

A comprehensive template for AI-driven C# development with full CI/CD pipeline support.

[![CI/CD Pipeline](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/workflows/CI%2FCD%20Pipeline/badge.svg)](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/actions)
[![.NET Version](https://img.shields.io/badge/.NET-8.0-blue.svg)](https://dotnet.microsoft.com/)
[![License: Unlicense](https://img.shields.io/badge/license-Unlicense-blue.svg)](http://unlicense.org/)

## Features

- **.NET 11 support**: Targets the current stable .NET release (`net11.0`); the SDK is pinned once in `global.json`
- **Cross-platform testing**: CI runs on Ubuntu, macOS, and Windows
- **Comprehensive testing**: xUnit tests with coverage reporting
- **Code quality**: EditorConfig + .NET analyzers with warnings as errors
- **Pre-commit hooks**: Automated code quality checks before commits
- **CI/CD pipeline**: GitHub Actions with multi-platform support
- **Changesets workflow**: Version-safe changelog management (like JavaScript Changesets)
- **Release automation**: Automatic NuGet publishing and GitHub releases
- **API documentation**: XML comment checks, DocFX builds, and opt-in GitHub Pages deployment

## Quick Start

### Using This Template

1. Click "Use this template" on GitHub to create a new repository
2. Clone your new repository
3. Update `src/MyPackage/MyPackage.csproj` with your package name and description
4. Rename the solution and project files as needed
5. Update imports in tests and examples
6. Build and start developing!

### Development Setup

```bash
# Clone the repository
git clone https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template.git
cd csharp-ai-driven-development-pipeline-template

# Build the project
dotnet build

# Run tests
dotnet test

# Run the example
dotnet run --project examples/BasicUsage
```

### Running Tests

```bash
# Run all tests
dotnet test

# Run tests with verbose output
dotnet test --verbosity normal

# Run tests with coverage
dotnet test --collect:"XPlat Code Coverage"

# Run a specific test
dotnet test --filter "FullyQualifiedName~CalculatorTests"
```

### Code Quality Checks

```bash
# Format code
dotnet format

# Check formatting (CI style)
dotnet format --verify-no-changes

# Build with warnings as errors
dotnet build --configuration Release /warnaserror

# Check file size limits
bun run scripts/check-file-size.mjs

# Run all checks
dotnet format --verify-no-changes && dotnet build --configuration Release /warnaserror && bun run scripts/check-file-size.mjs
```

## Project Structure

```
.
├── .changeset/                 # Changesets configuration
│   ├── config.json             # Changeset settings
│   ├── README.md               # Changeset instructions
│   └── *.md                    # Individual changesets
├── .github/
│   └── workflows/
│       ├── docs.yml            # DocFX build + GitHub Pages deployment
│       ├── release.yml         # CI/CD pipeline configuration
│       └── rerun-infrastructure-failures.yml # Reruns jobs GitHub never gave a runner
├── docs/                       # DocFX content (conceptual docs, TOC)
├── docfx.json                  # DocFX project configuration
├── examples/
│   ├── BasicUsage.cs           # Usage example
│   └── BasicUsage.csproj       # Example project
├── scripts/
│   ├── bump-version.mjs        # Version bumping utility
│   ├── check-file-size.mjs     # File size validation script
│   ├── create-github-release.mjs # GitHub release creation
│   ├── merge-changesets.mjs    # Merge multiple changesets
│   ├── validate-changeset.mjs  # PR changeset validation
│   └── version-and-commit.mjs  # CI/CD version management
├── src/
│   └── MyPackage/
│       ├── Calculator.cs       # Example implementation
│       ├── PackageInfo.cs      # Package version info
│       └── MyPackage.csproj    # Library project
├── tests/
│   └── MyPackage.Tests/
│       ├── CalculatorTests.cs  # Test suite
│       ├── PackageInfoTests.cs # Package info tests
│       └── MyPackage.Tests.csproj # Test project
├── .editorconfig               # Code style configuration
├── .gitignore                  # Git ignore patterns
├── .pre-commit-config.yaml     # Pre-commit hooks configuration
├── Directory.Build.props       # Shared build properties
├── MyPackage.sln               # Solution file
├── CHANGELOG.md                # Project changelog
├── CONTRIBUTING.md             # Contribution guidelines
├── LICENSE                     # Unlicense (public domain)
└── README.md                   # This file
```

## Design Choices

### Code Quality Tools

- **EditorConfig**: Consistent code style across all editors
  - Enforces naming conventions, formatting, and style rules
  - Integrated with .NET analyzers

- **.NET Analyzers**: Built-in static analysis
  - All warnings treated as errors
  - Latest analysis level enabled
  - Enforces best practices

- **Pre-commit hooks**: Automated checks before each commit
  - Runs dotnet format to ensure formatting
  - Builds with warnings as errors
  - Runs tests to prevent broken commits

### Testing Strategy

The template supports multiple levels of testing:

- **Unit tests**: In `tests/MyPackage.Tests/` using xUnit
- **Theory tests**: Data-driven tests with `[Theory]` and `[InlineData]`
- **Coverage**: Automatic collection with Coverlet
- **Examples**: In `examples/` directory (also serve as documentation)

### Changesets Workflow

This template uses a changesets workflow similar to [Changesets](https://github.com/changesets/changesets) in JavaScript:

Benefits:
- **No merge conflicts**: Multiple PRs can add changesets independently
- **Version safety**: Version bumps happen after PR merge, not before
- **Per-PR documentation**: Each PR documents its own changes
- **Automated releases**: Changesets are collected and processed automatically

```bash
# Create a changeset file
cat > .changeset/my-change.md << 'EOF'
---
'MyPackage': patch
---

Description of your changes
EOF
```

Version types:
- `major` - Breaking changes (1.x.x -> 2.0.0)
- `minor` - New features (x.1.x -> x.2.0)
- `patch` - Bug fixes (x.x.1 -> x.x.2)

### CI/CD Pipeline

The GitHub Actions workflow provides:

1. **Changeset validation**: Ensures PRs include a changeset file
2. **Linting**: dotnet format and build with warnings as errors
3. **Test matrix**: Ubuntu 24.04, macOS 15, and Windows Server 2025 with the .NET SDK from `global.json`
4. **Building**: Release build and package validation
5. **Release**: Automated versioning, NuGet publishing, and GitHub releases
6. **Infrastructure-failure reruns**: a job that GitHub never handed to a
   hosted runner (for example macOS during capacity constraints) is rerun
   automatically, at most twice, when no independent failures are present

Set the Codecov upload token as the `CODECOV_TOKEN` Actions secret under
**Settings → Secrets and variables → Actions**. The pipeline checks for it on
same-repository pull requests with Actions secret access, including documentation-only
changes. If it is missing, the check warns before merge and the pull request
skips coverage upload. On pushes to `main`, a missing token fails the check
and blocks automatic release. Fork and Dependabot-triggered pull requests skip
the token check.

### Documentation Site

The documentation workflow builds the API reference when documentation,
sources, or build configuration change. Deployments to GitHub Pages require
repository opt-in.

- Build configuration lives in [`docfx.json`](docfx.json).
- Conceptual docs live in [`docs/`](docs/).
- The [`docs.yml`](.github/workflows/docs.yml) workflow builds with DocFX and
  deploys with the official [`actions/deploy-pages`](https://github.com/actions/deploy-pages)
  action.
- Shared .NET build settings require XML comments for public C# declarations
  across the library, tests, and examples. DocFX treats site build warnings as
  errors.
- [`Doxyfile`](Doxyfile) checks public and protected C#, C, and C++ declarations
  under `src/`, `tests/`, and `examples/`, including parameter and return
  documentation. CI verifies the checksum of its pinned Doxygen release.

**One-time repository setup**: open **Settings → Pages**, set
**Source = GitHub Actions**, and set the repository variable
`DEPLOY_GITHUB_PAGES=true`. A qualifying push to `main` or a manual run
publishes the site at `https://<org>.github.io/<repo>/`.

The deploy job is intentionally gated on `push` to `main` (and manual
`workflow_dispatch`) rather than `release: published`. Gating on releases
prevents the very first deploy until a tag is cut, leaving `<org>.github.io/<repo>/`
returning 404 — exactly the failure documented in
[issue #15](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/issues/15).

### Release Automation

NuGet publishing supports [trusted publishing](https://learn.microsoft.com/en-us/nuget/nuget-org/trusted-publishing).
To configure it, create a policy on nuget.org for your repository owner,
repository name, and workflow file **`release.yml`** (file name only). Select
the package owner and a package glob with permission to publish new versions
(and new packages if needed). Leave the optional environment empty: this
template's release jobs do not use a GitHub Actions environment. Then set the
GitHub repository variable **`NUGET_USER`** to your NuGet profile username,
not your email address.

Before enabling publication in a generated repository, replace `MyPackage` and
`Your Name` in the project with your unique package identity and real author.
Confirm the NuGet package owner and configure the publisher for that exact
package, repository and `release.yml`; never register the template placeholder
or use a broad wildcard. Release preflight rejects placeholder settings. This
template does not have an intended public package identity configured yet.

Automatic, instant/manual release and preflight each attempt the SHA-pinned
official [`NuGet/login`](https://github.com/NuGet/login) exchange independently.
The publishing jobs request fresh one-hour keys after building. A successful
exchange selects `trusted-publishing`, even if a stored token is invalid. If
OIDC is unavailable or fails (including missing username or publisher policy),
the workflow selects the deliberately configured `NUGET_API_KEY` as
`token-fallback`; without either credential it reports `none` and fails.
Keep an intentional fallback secret after successful OIDC publication. The
workflow never creates, removes or rotates long-lived keys.

Only actual HTTP 401/403 rejection during OIDC publication permits one fallback
push. It first checks the exact version anonymously, preserves an already
accepted immutable publication, and otherwise retries the identical validated
package bytes/version once. HTTP 400 metadata errors, network errors and failed
builds/tests/docs remain fatal. Each method and sanitized reason is logged;
the final selected push must succeed. Keys never pass between jobs.

Preflight distinguishes configuration, authentication and authorization.
Username presence is configuration only. For an indexed package, preflight
checks the original fallback key against a published version. HTTP 401 or
403 blocks publication. Before first publication the verification-key request
checks credential validity only. Package authorization remains unknown until
publication. Unavailable probes are reported as warnings. GitHub repository reads verify
identity/access but cannot prove protected-branch writes. GH006/GH013 failures
require an authorized automation identity or approved flow, never weaker rules
or a force push. Fork PR preflight is report-only and needs no publishing secrets.

Before upload, the actual `.nupkg` must contain the expected identity/version,
SPDX license, library and unchanged bundled license. Publication is followed by
indexing, exact anonymous download/metadata validation and a consumer install,
build and execution in a fresh home/cache without inherited credentials. New
GitHub releases remain drafts until required assets are downloaded and their
hashes verified. Reruns preserve existing nonempty public asset bytes and repair
only missing/empty assets or drafts.

For setup automation, package-registry-manager owns the exact NuGet publisher
configuration; gh-manager manages generic GitHub settings and preserves caller
fallback secrets. Use official CLI/supported APIs, inspect saved policy state,
and use browser tooling only for web-only setup. Record the actual main run
SHA/URL, selected method and exact public package/version after setup repair.
A login step or green PR alone is not publication acceptance.

The release workflow supports two modes:

**Automatic Release** (on push to main):
1. Detects changesets in `.changeset/` directory
2. Merges multiple changesets if needed (using highest bump type)
3. Updates version in csproj and CHANGELOG.md
4. Creates git tag and pushes changes
5. Publishes to NuGet and creates GitHub release

Release naming adapts to the repository layout automatically. A normal C# repository uses `v<version>` tags and `<PackageId> <version>` release titles. When the C# package lives under `csharp/` in a multi-language monorepo, releases use `cs_v<version>` tags and `[C#] <version>` titles so they do not collide with other language releases. GitHub release notes include a NuGet badge that links to the exact published package version.

**Manual Release** (via workflow_dispatch):
- `instant` mode: Immediate version bump and release
- `changeset-pr` creates a PR with a changeset for review. A writer should
  review it and select **Approve workflows to run** when prompted. The
  dispatch reports blocked or missing checks for the generated head.
  Wait for all required checks before merging.

For unattended PR creation, install a GitHub App on this repository with
Contents and Pull requests write access. Set the `RELEASE_APP_CLIENT_ID`
Actions variable and `RELEASE_APP_PRIVATE_KEY` secret. Without the variable,
the workflow uses `GITHUB_TOKEN` and leaves approval to a writer.

### Workflow Maintenance

Hosted OS labels are pinned in all workflows. Review
[`actions/runner-images`](https://github.com/actions/runner-images) every
quarter and before an image's announced retirement. Migrate labels in a PR
and require the full .NET matrix to pass before merging. Versioned OS labels
still receive software updates; they prevent automatic OS-version migrations.
Repository-wide policy tests reject floating `-latest` runner labels and require
`init.defaultBranch=main` to be configured before every checkout.

The broken-link workflow uses [`lychee.toml`](lychee.toml) to limit GitHub to
two concurrent requests spaced one second apart. Lychee retries HTTP 408, 429 and 5xx.
The recovery script rechecks unanswered URLs using exponential backoff and
`Retry-After`, within a 180-second total budget. A link is recovered only after
an accepted HTTP response. Permanent errors such as 404 and missing local
files retain the existing Web Archive reporting and failure behavior.
Configuration, ignore-list, and link-check script changes also trigger the
link workflow.

#### Jobs that never get a hosted runner

When hosted capacity runs out (usually macOS arm64), GitHub cancels a queued
job with "The job was not acquired by Runner of type hosted even after
multiple attempts". The job has no runner and no steps, so no code ran, yet
the release and Pipeline Status gates see a failed job.

- [`rerun-infrastructure-failures.yml`](.github/workflows/rerun-infrastructure-failures.yml)
  runs after every failed `CI/CD Pipeline` or `Security` run and, through
  [`scripts/runner-acquisition.mjs`](scripts/runner-acquisition.mjs), reruns
  the failed jobs (and the release and status gates that depended on them)
  only when a job is runnerless, stepless **and** carries the not-acquired
  annotation. Missing jobs, duplicate IDs, unrelated failures and unexplained
  cancellations prevent recovery. A failed status gate must identify the
  affected prerequisite in its aggregate check. A job cancelled by concurrency while queued also has no runner
  and no steps; the annotation tells the two apart. Jobs that ran and failed
  are never rerun, superseded runs are left alone, and after attempt 3 the
  workflow fails with the `gh run rerun <id> --failed` command to use later.
- Pipeline Status stays red when a job was not acquired (nothing was tested)
  but names it with a `Hosted runner not acquired` error annotation.
- To release while only the macOS leg fails, set the repository variable
  `NON_BLOCKING_MACOS=true`. The leg then uses `continue-on-error`, and
  Pipeline Status annotates it as `Non-blocking job did not succeed`. The
  default keeps every leg blocking.

The rerun workflow uses the `workflow_run` trigger, which GitHub only reads
from the default branch, so it starts working once merged into `main`.
Check a run offline with
`GH_TOKEN=$(gh auth token) node experiments/issue-96/dry-run-rerun.mjs <owner/repo> <run-id>`.

## Configuration

### Updating Package Name

After creating a repository from this template:

1. Update `src/MyPackage/MyPackage.csproj`:
   - Change `PackageId` field
   - Update `RepositoryUrl`
   - Change description and authors

2. Rename the solution and project files:
   - `MyPackage.sln`
   - `src/MyPackage/`
   - `tests/MyPackage.Tests/`

3. Update project references in:
   - `examples/BasicUsage.csproj`
   - `tests/MyPackage.Tests/MyPackage.Tests.csproj`

4. Update imports in source files

### EditorConfig

Code style is configured in `.editorconfig`. Current configuration:

- 4-space indentation for C# files
- LF line endings
- File-scoped namespaces
- Expression-bodied members preferred
- var preferred where type is apparent

### Analyzer Configuration

Analyzers are configured in `Directory.Build.props`:

- All warnings treated as errors
- Latest analysis level enabled
- .NET analyzers enabled
- Code style enforcement in build

## Scripts Reference

| Script                              | Description                    |
| ----------------------------------- | ------------------------------ |
| `dotnet test`                       | Run all tests                  |
| `dotnet format`                     | Format code                    |
| `dotnet build /warnaserror`         | Build with strict warnings     |
| `dotnet run --project examples/BasicUsage` | Run example             |
| `bun run scripts/check-file-size.mjs` | Check file size limits       |
| `bun run scripts/bump-version.mjs`  | Bump version                   |

## Example Usage

```csharp
using MyPackage;

// Basic arithmetic
var sum = Calculator.Add(2, 3);       // 5
var product = Calculator.Multiply(2, 3);  // 6

Console.WriteLine($"2 + 3 = {sum}");
Console.WriteLine($"2 * 3 = {product}");

// Async operations
await Calculator.DelayAsync(1.0);  // Wait for 1 second
```

See `examples/BasicUsage.cs` for more examples.

## Contributing

Contributions are welcome! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

### Development Workflow

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make your changes and add tests
4. Run quality checks: `dotnet format && dotnet build /warnaserror && dotnet test`
5. Add a changeset file in `.changeset/`
6. Commit your changes (pre-commit hooks will run automatically)
7. Push and create a Pull Request

## License

[Unlicense](LICENSE) - Public Domain

This is free and unencumbered software released into the public domain. See [LICENSE](LICENSE) for details.

## Acknowledgments

Inspired by:
- [js-ai-driven-development-pipeline-template](https://github.com/link-foundation/js-ai-driven-development-pipeline-template)
- [python-ai-driven-development-pipeline-template](https://github.com/link-foundation/python-ai-driven-development-pipeline-template)
- [rust-ai-driven-development-pipeline-template](https://github.com/link-foundation/rust-ai-driven-development-pipeline-template)

## Resources

- [.NET Documentation](https://docs.microsoft.com/dotnet/)
- [xUnit Documentation](https://xunit.net/)
- [EditorConfig Documentation](https://editorconfig.org/)
- [.NET Analyzers](https://docs.microsoft.com/dotnet/fundamentals/code-analysis/overview)
- [Pre-commit Documentation](https://pre-commit.com/)
