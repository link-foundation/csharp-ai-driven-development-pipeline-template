# Actions and toolchain inventory

Latest stable release records on 2026-12-04. [action-pins.tsv](action-pins.tsv) records the verified commit for each remote workflow reference. Versions below link to publishers.

| GitHub Actions | Before | Latest stable | After |
| --- | --- | --- | --- |
| `actions/checkout` | 7.0.1 | [7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1) | 7.0.1 |
| `actions/setup-node` | 7.1.0 | [7.2.0](https://github.com/actions/setup-node/releases/tag/v7.2.0) | 7.2.0 |
| `actions/setup-dotnet` | 6.1.0 | [6.1.0](https://github.com/actions/setup-dotnet/releases/tag/v6.1.0) | 6.1.0 |
| `actions/setup-python` | Absent | [7.1.0](https://github.com/actions/setup-python/releases/tag/v7.1.0) | 7.1.0 |
| `oven-sh/setup-bun` | 2.2.0 | [2.2.0](https://github.com/oven-sh/setup-bun/releases/tag/v2.2.0) | 2.2.0 |
| `github/codeql-action/init`, `analyze` | 4.39.4 | [4.39.5](https://github.com/github/codeql-action/releases/tag/v4.39.5) | 4.39.5 |
| `actions/dependency-review-action` | 5.0.1 | [5.0.1](https://github.com/actions/dependency-review-action/releases/tag/v5.0.1) | 5.0.1 |
| `actions/upload-artifact` | 7.0.2 | [7.0.2](https://github.com/actions/upload-artifact/releases/tag/v7.0.2) | 7.0.2 |
| `actions/download-artifact` | 8.0.2 | [8.0.2](https://github.com/actions/download-artifact/releases/tag/v8.0.2) | 8.0.2 |
| `actions/configure-pages` | 6.0.0 | [6.0.0](https://github.com/actions/configure-pages/releases/tag/v6.0.0) | 6.0.0 |
| `actions/upload-pages-artifact` | 5.0.0 | [5.0.0](https://github.com/actions/upload-pages-artifact/releases/tag/v5.0.0) | 5.0.0 |
| `actions/deploy-pages` | 5.0.1 | [5.0.1](https://github.com/actions/deploy-pages/releases/tag/v5.0.1) | 5.0.1 |
| `lycheeverse/lychee-action` | 2.9.0 | [2.9.0](https://github.com/lycheeverse/lychee-action/releases/tag/v2.9.0) | 2.9.0 |
| `codecov/codecov-action` | 7.1.1 | [7.1.1](https://github.com/codecov/codecov-action/releases/tag/v7.1.1) | 7.1.1 |
| `NuGet/login` | 1.2.0 | [1.2.0](https://github.com/NuGet/login/releases/tag/v1.2.0) | 1.2.0 |
| `peter-evans/create-pull-request` | 8.1.3 | [8.1.3](https://github.com/peter-evans/create-pull-request/releases/tag/v8.1.3) | 8.1.3 |
| `zizmorcore/zizmor-action` | 0.8.1 | [0.9.2](https://github.com/zizmorcore/zizmor-action/releases/tag/v0.9.2) | 0.9.2 |

| Toolchain | Before | Latest stable | After or owner |
| --- | --- | --- | --- |
| Node.js | 26.13.1 | [26.14.0](https://nodejs.org/dist/index.json) | 26.14.0 |
| Bun | 1.4.4 | [1.4.5](https://github.com/oven-sh/bun/releases/tag/bun-v1.4.5) | 1.4.5 |
| .NET SDK | 11.0.100 | [11.0.100](https://dotnetcli.blob.core.windows.net/dotnet/release-metadata/11.0/releases.json) | 11.0.100 |
| .NET runtime | 11.0.0 | [11.0.0](https://dotnetcli.blob.core.windows.net/dotnet/release-metadata/11.0/releases.json) | 11.0.0, `net11.0` |
| CPython | 3.12.12 in the actionlint image | [3.15.2](https://www.python.org/downloads/release/python-3152/) | 3.15.2 |
| Pyflakes | 3.4.0 in the actionlint image | [4.1.0](https://pypi.org/project/pyflakes/4.1.0/) | 4.1.0 |
| pre-commit launcher | Local installer choice | [4.7.0](https://pypi.org/project/pre-commit/4.7.0/) | 4.7.0 |
| pre-commit-hooks | 6.0.0 | [6.0.0](https://github.com/pre-commit/pre-commit-hooks/releases/tag/v6.0.0) | 6.0.0 |
| Hook environment `ruamel.yaml` | Resolved by hook | [0.19.1](https://pypi.org/project/ruamel.yaml/0.19.1/) | 0.19.1 observed and audited |
| actionlint | 1.7.12 image | [1.7.12](https://github.com/rhysd/actionlint/releases/tag/v1.7.12) | 1.7.12 native archive, SHA-256 verified |
| ShellCheck | 0.11.0 in the actionlint image | [0.12.0](https://github.com/koalaman/shellcheck/releases/tag/v0.12.0) | 0.12.0 native archive, SHA-256 verified |
| zizmor | 1.32.0 | [1.33.1](https://pypi.org/project/zizmor/1.33.1/) | 1.33.1 in both audit steps |
| Lychee | 0.24.2 | [0.24.2](https://github.com/lycheeverse/lychee/releases/tag/lychee-v0.24.2) | 0.24.2 |
| Doxygen | 1.18.0 | [1.18.0](https://www.doxygen.nl/download.html) | 1.18.0, archive matched workflow SHA-256 |
| CodeQL bundle | 2.27.5 via CodeQL Action | [2.27.6](https://github.com/github/codeql-action/releases/tag/codeql-bundle-v2.27.6) | 2.27.6 via CodeQL Action |
| Linux CI | `ubuntu-26.04` | [Ubuntu 26.04](https://github.com/actions/runner-images) | `ubuntu-26.04` managed image |
| macOS CI | `xcode-27` | [Xcode 27](https://docs.github.com/en/actions/reference/runners/larger-runners) | `xcode-27` configured runner |
| Windows CI | `windows-2025` | [Windows Server 2025](https://github.com/actions/runner-images) | `windows-2025` managed image |
| Alpine base image | 3.23.3 in the actionlint image | [3.25.0](https://alpinelinux.org/releases/) | Removed with actionlint image |
| pip | Installer from Python distribution | [26.3](https://pypi.org/project/pip/26.3/) | 26.3 used for local validation |
| uv | Lock generator, local only | [0.13.13](https://pypi.org/project/uv/0.13.13/) | 0.13.13 used to regenerate the lock |
| pip-audit | Audit tool, local only | [2.10.1](https://pypi.org/project/pip-audit/2.10.1/) | 2.10.1 used for local auditing |

The actionlint binary is built using its upstream Go version. GitHub's hosted runners and the Node distributions ship their own tooling. For example, the official Node 26.14.0 archive includes npm 11.21.3 while [npm latest](https://registry.npmjs.org/npm/latest) resolves to 12.2.3. The application installs through Bun. Modifying the internals of these published distributions would create distinct, locally maintained distributions.

No existing direct package, runtime or action crossed a major in this refresh. DocFX's runtime support change was checked separately. For stable releases below 1.0, both the zizmor action input surface and the analyzer's changed release were checked. The pre-existing ESLint 10, TypeScript 7 and .NET 11 majors already have current project configuration. [zizmor-action 0.9.2](https://github.com/zizmorcore/zizmor-action/releases/tag/v0.9.2) · [zizmor 1.33.1](https://github.com/zizmorcore/zizmor/releases/tag/v1.33.1)
