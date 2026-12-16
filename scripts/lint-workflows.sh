#!/bin/sh
# actionlint skips these integrations when their executables are missing.
set -eu
for tool in actionlint shellcheck pyflakes; do
  command -v "$tool" >/dev/null || { echo "Required lint integration missing: $tool" >&2; exit 1; }
done
# shellcheck disable=SC2016 # This is deliberately invalid input for the probe.
if printf '%s\n' '#!/bin/sh' 'echo $UNSET_VARIABLE' | shellcheck - >/dev/null 2>&1; then
  echo 'ShellCheck regression: expected finding was missed' >&2
  exit 1
fi
if printf '%s\n' 'undefined_variable' | pyflakes >/dev/null 2>&1; then
  echo 'Pyflakes regression: expected finding was missed' >&2
  exit 1
fi
sh experiments/issue-82/verify-lint-integrations.sh
sh experiments/issue-108/verify-actionlint-exception.sh
# Remove these exact schema exceptions when rhysd/actionlint #654/#711 ship.
actionlint -color -ignore 'unexpected key .queue. for .concurrency. section' \
  -ignore 'specifying action "\$/\.github/actions/(csharp-layout|setup-bun)" in invalid format because ref is missing'
find scripts experiments -type f -name '*.sh' -exec shellcheck '{}' +
