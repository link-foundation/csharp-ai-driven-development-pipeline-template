#!/usr/bin/env bash
# Requires the SDK in global.json and Doxygen 1.19.0 on PATH.
set -euo pipefail

root="$(git -C "$(dirname "${BASH_SOURCE[0]}")" rev-parse --show-toplevel)"
scratch="$(mktemp -d)"
trap 'if [[ $? -eq 0 ]]; then rm -rf "$scratch"; else echo "Logs and fixtures retained in $scratch" >&2; fi' EXIT

# Copy the current sources and build settings without existing build outputs.
cd "$root"
git ls-files -z --cached --others --exclude-standard -- \
  .config scripts/docfx.py .editorconfig Directory.Build.props Doxyfile docfx.json docs examples global.json MyPackage.sln src tests |
  tar --create --file - --null --files-from - |
  tar --extract --file - --directory "$scratch"
cd "$scratch"

expect_failure() {
  local diagnostic="$1" log="$2"
  shift 2
  if "$@" > "$log" 2>&1 || ! grep -m 1 -F "$diagnostic" "$log"; then
    echo "Expected failure containing '$diagnostic' in $log" >&2
    return 1
  fi
}

dotnet restore --locked-mode > restore.log 2>&1
dotnet build --no-restore --configuration Release > build.log 2>&1
for project in src/MyPackage/MyPackage.csproj tests/MyPackage.Tests/MyPackage.Tests.csproj examples/BasicUsage.csproj; do
  fixture="${project%/*}/DocumentationProbe.cs"
  printf '%s\n' 'namespace MyPackage;' 'public sealed class DocumentationProbe { }' > "$fixture"
  expect_failure 'error CS1591' "${project##*/}.log" \
    dotnet build "$project" --no-restore --configuration Release -p:BuildProjectReferences=false
  rm "$fixture"
done

dotnet tool restore > tool-restore.log 2>&1
python scripts/docfx.py docfx.json -o _site --warningsAsErrors > docfx-clean.log 2>&1
printf '\n[Broken link](documentation-probe-missing.md)\n' >> docs/index.md
python scripts/docfx.py docfx.json -o _site > docfx-warning.log 2>&1
grep -F 'documentation-probe-missing.md' docfx-warning.log
expect_failure 'documentation-probe-missing.md' docfx-error.log \
  python scripts/docfx.py docfx.json -o _site --warningsAsErrors

doxygen Doxyfile > doxygen-clean.log 2>&1
cat > examples/documentation-probe.hpp <<'EOF'
/// A fixture for the native documentation gate.
struct DocumentationProbe {
    void undocumented();

    /// Sets the size of the fixture.
    void setSize(int size);
};
EOF
expect_failure 'undocumented' doxygen-error.log doxygen Doxyfile
grep -F 'parameters of member DocumentationProbe::setSize are not documented' doxygen-error.log
