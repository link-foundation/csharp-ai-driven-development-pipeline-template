# MyPackage Documentation

Welcome to the MyPackage API documentation site, published from this template's
GitHub Pages deployment workflow.

## Quick links

- [API reference](xref:MyPackage) — auto-generated from XML doc comments in `src/`.
- [Roadmap](roadmap/preview-regeneration.md) — deferred work tracked in-repo.
- [Project README](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template#readme)
- [Contributing guide](https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/blob/main/CONTRIBUTING.md)

## How this site is built

`docfx.json` at the repository root drives a [DocFX](https://dotnet.github.io/docfx/)
build. The documentation workflow checks XML comments across the C# solution,
runs Doxygen for coverage, and restores DocFX with `dotnet tool restore`.
Use the Python launcher to apply the YamlDotNet security update in a private copy when running
`python scripts/docfx.py docfx.json -o _site --warningsAsErrors`.

To configure Pages for a repository created from this template, set
**Settings → Pages → Source = GitHub Actions** and the repository variable
`DEPLOY_GITHUB_PAGES=true`. A push to `main` that touches documentation,
sources, or build configuration, or a manual run of the workflow, publishes the site.
