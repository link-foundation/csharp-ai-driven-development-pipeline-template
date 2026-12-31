Could the action expose an optional expected signing fingerprint for CLI checksum verification?

Minimal example with codecov/codecov-action v7.2.0 on Ubuntu and CLI v11.4.0

```yaml
- uses: codecov/codecov-action@v7.2.0
  with:
    version: v11.4.0
```

The input schema has no signer selection. The wrapper imports the key and runs GPG verification, but consumers wanting to require a particular reviewed signer must add their own check. This is a feature request for an additional trust policy.

In https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/pull/157 we use a step-local GNUPGHOME and a gpg wrapper to add --assert-signer only to verification. Could an optional input pass the expected full fingerprint to the verification step or check GPG's machine-readable VALIDSIG output on platforms without --assert-signer? A test could verify that a different valid fixture signer fails when a fingerprint is configured, while imports and the current default behavior remain unchanged.
