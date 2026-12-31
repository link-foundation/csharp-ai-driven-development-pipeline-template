The latest DocFX 2.82.0 tool on NuGet includes YamlDotNet 18.1.0 for both the .NET 10 and 11 hosts. GitHub lists 18.1.2 as the first patched release for GHSA-r5w3-c3gf-w53h. Could you update the package reference to at least 18.1.2 and publish a servicing release?

A minimal inventory check with no malformed input

```sh
curl -fsSL https://api.nuget.org/v3-flatcontainer/docfx/2.82.0/docfx.2.82.0.nupkg -o docfx.zip
unzip -p docfx.zip tools/net11.0/any/docfx.deps.json | jq '.libraries | keys[] | select(startswith("YamlDotNet/"))'
```

This prints "YamlDotNet/18.1.0". A normal NuGet project audit can miss tool-local assemblies. A release check on the packaged .deps.json files would catch them. Our temporary workaround in https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/pull/157 stages the tool outside the cache and uses the SHA-256 verified 18.1.2 DLL from NuGet.
