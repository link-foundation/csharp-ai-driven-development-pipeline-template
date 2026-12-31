#!/usr/bin/env bash
set -euo pipefail

# Reviewed against https://docs.codecov.com/docs/codecov-uploader.
fingerprint=27034E7FDB850E0BBC2C62FF806BB28AED779869
home=$(mktemp -d "${RUNNER_TEMP:?}/codecov.XXXXXXXX")
printf '%s:6:\n' "$fingerprint" | gpg --homedir "$home" --batch --import-ownertrust
# The action imports keys at runtime. --assert-signer must apply only to
# verification, since it also fails commands that produce no signature.
cat > "$home/gpg" <<SCRIPT
#!/usr/bin/env bash
if [[ " \$* " == *" --verify "* ]]; then
  exec /usr/bin/gpg --assert-signer $fingerprint "\$@"
fi
exec /usr/bin/gpg "\$@"
SCRIPT
chmod 700 "$home/gpg"
printf 'home=%s\npath=%s:%s\n' "$home" "$home" "$PATH" >> "${GITHUB_OUTPUT:?}"
