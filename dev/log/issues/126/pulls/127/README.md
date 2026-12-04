# Dependency update research and verification

Registry snapshot taken on 2026-12-04 against `main` at `1a6c8b030674b05c9cc3c3534169d3b721431cb5`. The issue contained one maintainer comment with the baseline CI runs. The sub-issue, initial PR conversation, inline comment and review endpoints returned empty lists. The issue, comment and query results are stored alongside this report. [Issue #126](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/issues/126) · [PR #127](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/pull/127)

- [Requirement and verification plan](plan.md)
- [Resolved npm, Python and NuGet package inventory](packages.md)
- [CI actions, language runtimes and standalone tools](toolchains.md)
- [Selected local verification output](local-verification.log)
- [Main run failure excerpts](main-failures.log)

## Main pipeline investigation

| Main head | Update | Pipeline | Result |
| --- | --- | --- | --- |
| `1c3752f` | Before all four dependency merges | [47335471151](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/actions/runs/47335471151) | Publication gates and aggregate failed |
| After #117 | `@types/bun` 1.4.5 | [47392755824](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/actions/runs/47392755824) | Same gate failures |
| After #118 | CodeQL Action 4.39.4 | [47392770140](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/actions/runs/47392770140) | Same gate failures |
| After #119 | Dependency review action 5.0.1 | [47392787335](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/actions/runs/47392787335) | Same gate failures |
| `1a6c8b0` after #120 | Coverlet 10.1.1 | [47392801733](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/actions/runs/47392801733) | Same gate failures. Lint, test on all three platforms and package build passed. |

The post-merge [security run](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/actions/runs/47392801821), [docs build](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/actions/runs/47392801768) and [workflow linter](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/actions/runs/47392801749) passed. This comparison found no failing build, test, lint, type-check or security job attributable to the four merges. The updated tree contains all four changes and supersedes CodeQL with 4.39.5.

The post-merge pipeline has three failing jobs. Its full log reports:

| Source log line | Evidence | Completion status |
| --- | --- | --- |
| 243 | NuGet OIDC returns HTTP 401 because no matching trusted publisher policy exists for the configured owner. | Repository and package publisher must configure an authorized policy for the real package. |
| 269, 271 | `MyPackage` and `Your Name` are template placeholders. NuGet push returns HTTP 403 for insufficient permission. | Package publisher must supply an owned package identity and authorized publishing credentials. |
| 347 | Codecov reports that `CODECOV_TOKEN` is missing in the default-branch context. | Repository publisher must configure the Codecov credential for the intended repository. |
| 3642 | Pipeline Status rolls up the two failing gates. | Rerun on `main` after publisher configuration. |

The existing workflow already reports these configuration gaps in PRs and fails on `main` with actionable messages. Local package consumption, coverage generation and the release experiment verify the code paths available without publisher access. The publication checks require configuration on the owning services, so the requirement for green default-branch CI remains open. [NuGet trusted publishing](https://learn.microsoft.com/en-us/nuget/nuget-org/trusted-publishing) · [Codecov action token guidance](https://github.com/codecov/codecov-action#usage)

## Ecosystem decisions

- **JavaScript and TypeScript.** Registry dist-tags identify current direct releases. Bun is the repository's existing installer. Regenerating `bun.lock` with Bun preserves Bun's integrity metadata and covers optional platform packages without introducing an npm lock. Current direct packages keep ESLint and its cache utilities on some earlier transitive lines. Their exact published ranges appear in the inventory. An override across those ranges would bypass upstream's compatibility declarations. [Bun update documentation](https://bun.com/docs/pm/cli/update)
- **Python and shell.** Repository Python scripts use the standard library. The root requirements lock manages Python CI and development tools with hashes, while the declared Python version supplies the interpreter to GitHub Actions. uv regenerated the pip-compatible lock. pip-audit audits its complete resolved graph. The native actionlint and ShellCheck archives let CI update ShellCheck, Python and Pyflakes independently. The integration probe detects silently disabled shell analysis. ShellCheck 0.12.0 exposed SC2337 in the release experiment. The experiment now uses Git's history filter, which avoids the early pipe close under `pipefail`.
- **C# and .NET.** The current stable SDK keeps the existing `net11.0` target. The test and CLI tool updates retain their majors. DocFX 2.82.0 announced a breaking runtime change within its existing major, removing .NET 8 and 9 support. Both the docs runner and local docs verification use .NET 11. The tests lock refreshed with NuGet's resolver. The example and library have no package dependencies, so regenerated locks match the baseline bytes. DocFX's bundled assembly versions come from its published tool manifest. Independent substitution would require a repackaged upstream tool. The appendix records its bundles and GitHub's advisory query returned no matches for their published coordinates. [DocFX 2.82.0 releases](https://github.com/dotnet/docfx/releases/tag/v2.82.0) · [NuGet dependency resolution](https://learn.microsoft.com/en-us/nuget/concepts/dependency-resolution)
- **Actions and automation.** The release table covers every remote `uses:` reference. setup-bun reads `package.json` through its upstream version-file option, including the composite's alternate layout. zizmor's existing action now owns both invocations with one analyzer version. GitHub's current Dependabot schema covers `bun`, `pip`, `nuget`, `dotnet-sdk`, `github-actions` and `pre-commit`. The new root pip entry covers the added lock. Renovate can also watch custom standalone binary pins, but the existing six ecosystem configurations remain sufficient for the manifests requested here. [setup-bun](https://github.com/oven-sh/setup-bun) · [Dependabot options](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference) · [Renovate custom managers](https://docs.renovatebot.com/modules/manager/regex/)
- **Infrastructure.** The workflow image was the repository's only Docker dependency. Its native replacement keeps strict artifact checksums and covers scripts previously checked in the image. No tracked active Dockerfile, Terraform, Helm or submodule was found. HTML and shell use the existing DocFX and shell workflow tooling. The runner labels already select the current supported stacks in use. The dependency review included current release notes and the repository's documented update process. [Dependency update practices](https://github.com/link-assistant/hive-mind/blob/main/docs/DEPENDENCY-UPDATE-BEST-PRACTICES.md)

## Upstream reports and retained workarounds

| Dependency | Evidence and outcome |
| --- | --- |
| actionlint | Updated the existing report with current image inventory, SC2337 and the verified native workaround. [Upstream report](https://github.com/rhysd/actionlint/issues/779#issuecomment-7420999498) |
| Bun | Updated the existing report with a six-second Bun 1.4.5 regression probe. `bunfig.toml` still times out after five seconds, while the file-local timeout passes. [Upstream report](https://github.com/oven-sh/bun/issues/7789#issuecomment-7421000176) |
| NuGet | Filed the missing EOF newline with a standalone SDK 11.0.100 reproduction and writer-level fix proposal. The existing hook normalizes committed locks. [Upstream report](https://github.com/NuGet/Home/issues/15168) |
| Lychee | Version 0.24.2 still makes one request in the bounded TLS reset probe with two retries configured. Keep the existing classified recheck. [Upstream report](https://github.com/lycheeverse/lychee/issues/2297#issuecomment-6878833021) |
| actionlint syntax | Keep the narrow queue and self-repository exceptions. The workflow tests verify that unrelated diagnostics still fail. [Queue schema](https://github.com/rhysd/actionlint/issues/654) · [Self-repository syntax](https://github.com/rhysd/actionlint/issues/711) |
| GitHub runner and artifact toolkit | Keep existing output guarding and compatible artifact merging while the tracked upstream issues remain open. [Runner](https://github.com/actions/runner/issues/4692#issuecomment-6878833407) · [Toolkit](https://github.com/actions/toolkit/issues/2003) · [download-artifact](https://github.com/actions/download-artifact/issues/484#issuecomment-6878833830) |

The exact text of the three new reports and updates is stored in [upstream](upstream/).
