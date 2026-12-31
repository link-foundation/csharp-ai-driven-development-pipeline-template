# CI tools and language runtimes on 2026-12-31

Resolved releases with `experiments/latest-actions.sh`. CodeQL publishes action and bundle releases separately. The stable action tag supplies its CLI via defaults.json. Checked every workflow and both composites.

| Repository | Before | Latest and selected | Commit |
| --- | --- | --- | --- |
| NuGet/login | v1.2.0 | [v1.2.0](https://github.com/NuGet/login/releases/tag/v1.2.0) | `8d196754b4036150537f80ac539e15c2f1028841` |
| actions/checkout | v7.0.1 | [v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1) | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| actions/configure-pages | v6.0.0 | [v6.0.0](https://github.com/actions/configure-pages/releases/tag/v6.0.0) | `45bfe0192ca1faeb007ade9deae92b16b8254a0d` |
| actions/create-github-app-token | v3.5.0 | [v3.5.0](https://github.com/actions/create-github-app-token/releases/tag/v3.5.0) | `acaece7d8da19e4b5d04e168913c70a76932682e` |
| actions/dependency-review-action | v5.0.1 | [v5.0.1](https://github.com/actions/dependency-review-action/releases/tag/v5.0.1) | `bbc44d14a204704ccc493733616cd1e93a0321ec` |
| actions/deploy-pages | v5.0.1 | [v5.0.1](https://github.com/actions/deploy-pages/releases/tag/v5.0.1) | `368f82528645a54fb793d4d04e342629a3f51346` |
| actions/download-artifact | v8.0.2 | [v8.0.2](https://github.com/actions/download-artifact/releases/tag/v8.0.2) | `9000827ccba6bdab643e8b6fd33ac0654aef8333` |
| actions/setup-dotnet | v6.1.0 | [v6.1.0](https://github.com/actions/setup-dotnet/releases/tag/v6.1.0) | `0f4a354dd5547a28c70b7853dbd95d5b67886e73` |
| actions/setup-node | v7.2.0 | [v7.2.0](https://github.com/actions/setup-node/releases/tag/v7.2.0) | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` |
| actions/setup-python | v7.1.0 | [v7.1.0](https://github.com/actions/setup-python/releases/tag/v7.1.0) | `6d4fd22b20465ccc0f7354476588e8df7c9ca0e0` |
| actions/upload-artifact | v7.0.2 | [v7.0.2](https://github.com/actions/upload-artifact/releases/tag/v7.0.2) | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` |
| actions/upload-pages-artifact | v5.0.1 | [v5.0.1](https://github.com/actions/upload-pages-artifact/releases/tag/v5.0.1) | `184611a949513b20f61dfa428290541c8711cfdf` |
| codecov/codecov-action | v7.1.1 | [v7.2.0](https://github.com/codecov/codecov-action/releases/tag/v7.2.0) | `84b928902c8a96b3233d9019a0c1384c2a593d32` |
| github/codeql-action | v4.39.7 | [v4.39.7](https://github.com/github/codeql-action/releases/tag/v4.39.7) | `536ab0cf61cdc964bbc218ac93b5274e7c297b2c` |
| lycheeverse/lychee-action | v2.9.0 | [v2.9.0](https://github.com/lycheeverse/lychee-action/releases/tag/v2.9.0) | `e7477775783ea5526144ba13e8db5eec57747ce8` |
| oven-sh/setup-bun | v2.2.0 | [v2.2.0](https://github.com/oven-sh/setup-bun/releases/tag/v2.2.0) | `0c5077e51419868618aeaa5fe8019c62421857d6` |
| peter-evans/create-pull-request | v8.1.5 | [v8.1.5](https://github.com/peter-evans/create-pull-request/releases/tag/v8.1.5) | `e5b5aa8e18f676760a46ca8f5678522165749f77` |
| zizmorcore/zizmor-action | v0.9.2 | [v0.10.0](https://github.com/zizmorcore/zizmor-action/releases/tag/v0.10.0) | `1e39f8d373aa54ec2f761ee0c382a90848d21b38` |

| Tool | Before | Latest stable | Selected |
| --- | --- | --- | --- |
| [Node.js](https://nodejs.org/dist/index.json) | 26.14.0 | 26.15.1 | 26.15.1, excluding 27 alpha |
| [Bun](https://github.com/oven-sh/bun/releases/tag/bun-v1.5.0) | 1.4.5 | 1.5.0 | 1.5.0 |
| [CPython](https://www.python.org/downloads/release/python-3153/) | 3.15.2 | 3.15.3 | 3.15.3 |
| [.NET SDK](https://dotnetcli.blob.core.windows.net/dotnet/release-metadata/11.0/releases.json) | 11.0.101 | 11.0.101 | 11.0.101 |
| .NET runtime | 11.0.1 | 11.0.1 | 11.0.1, net11.0 with latest stable C# |
| [pre-commit-hooks](https://github.com/pre-commit/pre-commit-hooks/releases/tag/v6.0.0) | 6.0.0 | 6.0.0 | 6.0.0 |
| [ruamel.yaml](https://pypi.org/project/ruamel.yaml/) | hook managed | 0.19.1 | 0.19.1 |
| [actionlint](https://github.com/rhysd/actionlint/releases/tag/v1.7.12) | 1.7.12 | 1.7.12 | 1.7.12 |
| [ShellCheck](https://github.com/koalaman/shellcheck/releases/tag/v0.12.0) | 0.12.0 | 0.12.0 | 0.12.0 |
| [zizmor](https://github.com/zizmorcore/zizmor/releases/tag/v1.34.0) | 1.33.1 | 1.34.0 | 1.34.0 |
| [Lychee](https://github.com/lycheeverse/lychee/releases/tag/lychee-v0.25.0) | 0.24.2 via action | 0.25.0 | 0.25.0 |
| [Doxygen](https://github.com/doxygen/doxygen/releases/tag/Release_1_19_0) | 1.18.0 | 1.19.0 | 1.19.0 with release SHA-256 |
| [CodeQL](https://github.com/github/codeql-action/releases/tag/codeql-bundle-v2.27.7) | 2.27.7 | 2.27.7 | action default |
| [Codecov CLI](https://pypi.org/project/codecov-cli/) | latest | 11.4.0 | 11.4.0 |
| [Ubuntu](https://github.com/actions/runner-images) | 26.04 | 26.04 | 26.04 |
| Windows Server | 2025 | 2025 | 2025 |
| macOS ARM64 | xcode-27 | xcode-27 | macos-26 due to [runner acquisition failures](https://github.com/actions/runner-images/issues/15616) |
| [uv](https://pypi.org/project/uv/) | local only | 0.14.0 | 0.14.0 |
| [pip-audit](https://pypi.org/project/pip-audit/) | local only | 2.10.1 | 2.10.1 |
