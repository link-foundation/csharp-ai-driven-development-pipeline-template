# Dependency refresh and CI investigation

[Issue 156](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/issues/156) · [Pull request 157](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/pull/157) · 2026-12-31 · base `19a8c91`

The [issue snapshot](issue.json) and [only issue comment](comments.json) set the scope. The paginated sub-issue, PR conversation, inline and review endpoints were empty at intake. The previously merged [CI changes](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/pull/155) and [dependency refresh](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/pull/127) supplied the release gates and inventory tooling.

## Requirements, decisions and verification plan

| Requirement | Approach and acceptance evidence |
| --- | --- |
| Check all eight automatic merges and recheck the maintainer's pending runs | Compare [main runs](main.json) and the [pipeline](52956766684.tsv) and [security](52956766625.tsv) jobs with the failure excerpts below. Preserve #137–142, #144 and #145, including create-pull-request 8.1.5 already on main. |
| Supersede #143 and #146, address conflicts and cancellations | Regenerate one Bun lock on the merged base with ESLint 10.17.0 and Prettier 3.10.3. Verify frozen install, lint, formatting, checkJs and helper tests. Keep all three platforms required by default. |
| Inventory every direct and transitive dependency and explain exceptions | [Registry tables](packages.md) and [tools and action SHAs](tools.md). Compare release tags with published stable versions following the [dependency guide](https://github.com/link-assistant/hive-mind/blob/main/docs/DEPENDENCY-UPDATE-BEST-PRACTICES.md). |
| JavaScript and TypeScript | Resolve npm latest tags, pin exact packages, raise Node and Bun floors together with version files, and regenerate with Bun to preserve platform variants and integrity metadata. No npm lock is consumed here. |
| Python | Refresh CPython from the [release index](https://www.python.org/downloads/) and [runner manifest](https://github.com/actions/python-versions). Compile the entire universal lock with uv --upgrade and reinstall with hashes. Check Pyflakes, pre-commit and pip-audit. |
| C# and .NET | Compare SDK, framework, test packages, library, example and DocFX. Force reevaluation of the three locks, then verify a locked restore, format, Release build, tests, package, docs and NuGet audit. |
| Actions and infrastructure | Resolve both composites and all workflows, verify Doxygen's archive digest, run actionlint with ShellCheck and Pyflakes, and run both zizmor policies. The hook release remains current. There is no active container image, Terraform, Helm or submodule. HTML uses the documentation pipeline and shell uses the workflow pins. |
| Keep automation current | Checked [Dependabot's supported ecosystems](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference). Weekly Bun, pip, pre-commit, dotnet-sdk, NuGet and Actions entries already cover the root, .config, all three project directories and composites. No manifest moved. [Renovate custom managers](https://docs.renovatebot.com/modules/manager/regex/) could track raw binary URLs separately. |
| Migrate majors, remove duplication and align pins | Review the changes below, check all active references and preserve historical evidence. Run the existing regression suite plus early-timer and exhausted-response cases. |
| Security, upstream feedback and release | Audit the resolved trees, keep publication failures actionable on main, retain the pull request preflight, record upstream reports, add a patch changeset and verify the latest head in CI. |

## Failure analysis

- [Windows job 160260119092](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/actions/runs/51837168008/job/160260119092) failed in CalculatorTests.cs line 163. [Run log lines 2824–2845](windows-failure.log) show 99.8 ms for 100 ms. Uploading Pages artifacts does not call the calculator. A single timer wait has limited resolution, and wall-clock time can jump. The [.NET maintainers](https://github.com/dotnet/runtime/issues/100455) classify early wakes as expected OS behavior. Measure elapsed time with Stopwatch and wait out a positive remainder. A fractional millisecond exercises truncation without relaxing the assertion. Preserve zero, infinite and canceled delay behavior.
- [#143 jobs](51837161568.tsv) and [#146 jobs](51837182227.tsv) show successful lint, Linux and Windows. Both [check annotations](runner-annotations.txt) report unassigned hosted runners. The cancelled jobs have no step logs. An aggregate status failure followed each cancellation. The [runner image list](https://github.com/actions/runner-images) offers another ARM64 pool, macos-26. Use it until the xcode-27 acquisition problem is fixed. Existing bounded infrastructure reruns and opt-in macOS policy remain intact.
- Main after all merges passed Workflow lint and Security including CodeQL. Linux and Windows passed. At capture xcode-27 was queued. The [main job excerpts](main-failures.log) show job 163959570660 lines 291 and 316–317 reporting no matching trusted publisher policy, placeholder package identity and HTTP 403 for a fallback key without push scope. Job 163959570988 line 50 requests CODECOV_TOKEN. Only the publisher can supply an owned package identity, matching NuGet policy or scoped key and repository upload token. Main green remains blocked. The PR must stay unmerged.

## Compatibility and upstream work

No direct dependency crossed a major. The cache graph moved some callers through [Hashery 2](https://github.com/jaredwray/hashery/releases/tag/v2.0.0) to [3](https://github.com/jaredwray/hashery/releases/tag/v3.0.0) and [Hookified 3](https://github.com/jaredwray/hookified/releases/tag/v3.0.0). The [Hashery migration notes](https://github.com/jaredwray/hashery#migration-from-v2-to-v3) and [Hookified README](https://github.com/jaredwray/hookified) describe the logger and hook type renames and Node 22.18 floor. Only the cache packages call those APIs. Node 26.15.1 satisfies the floor. Older nested versions in the tables follow the listed parent ranges. Forcing incompatible replacements would change the parent API contract. DocFX's bundled binaries require a new upstream build for independent updates.

[Lychee 0.25](https://github.com/lycheeverse/lychee/pull/2324) delegates rejected 408, 429 and 5xx to its retry policy. The workflow selects it explicitly because the action defaults to 0.24.2. The fallback skips answered URLs and still handles transport failures and Retry-After during recovery. [zizmor 1.34](https://github.com/zizmorcore/zizmor/releases/tag/v1.34.0) removed its file cache. Neither invocation supplies the obsolete flag.

| Upstream | Disposition |
| --- | --- |
| [Runner images](https://github.com/actions/runner-images/issues/15616#issuecomment-8254288954) | Added both acquisition failures and a minimal job. |
| [Bun timeout](https://github.com/oven-sh/bun/issues/7789#issuecomment-8254290245) | Confirmed Bun 1.5.0 times out a six-second test after five seconds despite a seven-second configuration. Keep the file-local setting. |
| [Codecov action](https://github.com/codecov/codecov-action/issues/1985) | Requested an expected signer input after checking v7.2.0. Keep the isolated GPG wrapper. |
| [Setup Bun](https://github.com/oven-sh/setup-bun/issues/197) and [artifact download](https://github.com/actions/download-artifact/pull/506) | The current releases still need the previously reported bounded download recovery. |
| [Actionlint](https://github.com/rhysd/actionlint/issues/779#issuecomment-7420999498), [queue](https://github.com/rhysd/actionlint/issues/654), [self references](https://github.com/rhysd/actionlint/issues/711), [labels](https://github.com/rhysd/actionlint/issues/682) | Same release and previously reported limitations. Keep native tools and narrow exceptions, removing the unused xcode-27 label. |
| [Runner output](https://github.com/actions/runner/issues/4692#issuecomment-6878833407), [artifact toolkit](https://github.com/actions/toolkit/issues/2003), [download merge](https://github.com/actions/download-artifact/issues/484#issuecomment-6878833830) | Retain existing guards for previously reported behavior. |
| [DocFX](https://github.com/dotnet/docfx/issues/11284) | [Stock scan](before-overlay.jsonl) found GHSA-r5w3-c3gf-w53h in the bundled YamlDotNet 18.1.0. Use scripts/docfx.py for every invocation. The original tool cache remains unchanged. The host trace confirmed 18.1.2.0 in the private copy. [Staged scan](advisories.jsonl) found no advisories. |
| [Lychee](https://github.com/lycheeverse/lychee/issues/2297#issuecomment-8254525298) | [Connection reset probe](lychee-reset.json) still makes a single attempt on 0.25.0. |
| [NuGet](https://github.com/NuGet/Home/issues/15168#issuecomment-8254526309) | Normalize final newlines after lock generation as required by the hooks. |

## Verification

[Main job history](merge-jobs.tsv) shows publishing failures before the merges as well. The recheck of 52956766684 still showed xcode-27 queued after Linux and Windows passed.

Local Linux ARM64 checks passed with the pinned toolchains. Frozen Bun install, ESLint, Prettier, type checking and all 449 helper tests passed. The JavaScript audit returned no findings. Python passed hashed installation, dependency consistency checks, Pyflakes, two launcher tests and pip-audit. Both zizmor policies passed offline alongside actionlint and ShellCheck.

All three NuGet locks were regenerated. Only the test lock needed a newline change. Locked restore, formatting, Release build with warnings as errors, all 22 tests, pack, the isolated consumer test and the transitive vulnerability audit passed. VSTest warned that it could not save optional session artifacts in this sandbox (errno 22). Cobertura output was generated. Doxygen, DocFX with warnings as errors and the documentation failure probes passed. Pre-commit was installed in an isolated environment and run manually on each staged change.
