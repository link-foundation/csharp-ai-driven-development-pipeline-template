import { describe, expect, test } from 'bun:test';
import { detectChangeOutputs, requiresChangeset } from './detect-code-changes.mjs';

const EXCLUDED_EVENT_MATRIX = [
  ['pull_request', 'experiments/repro.mjs'],
  ['push', 'experiments/repro.md'],
  ['pull_request', 'dev/log/repro.mjs'],
  ['push', 'dev/log/repro.md'],
  ['pull_request', 'docs/case-studies/repro.mjs'],
  ['push', 'docs/case-studies/repro.md'],
];

describe('code change detection', () => {
  test.each(EXCLUDED_EVENT_MATRIX)(
    '%s ignores excluded-only change %s',
    (_eventName, changedFile) => {
      expect(detectChangeOutputs([changedFile])).toEqual({
        'any-code-changed': 'false',
      });
    },
  );

  test.each([
    'src/MyPackage/Calculator.cs',
    'scripts/check-file-size.mjs',
    '.github/workflows/release.yml',
    '.node-version',
    '.python-version',
    'requirements-dev.in',
    'requirements-dev.txt',
    'csharp/requirements-dev.txt',
    'lychee.toml',
  ])('detects code change %s', (changedFile) => {
    expect(detectChangeOutputs([changedFile])).toEqual({
      'any-code-changed': 'true',
    });
  });

  test('detects code when excluded and included files are mixed', () => {
    expect(
      detectChangeOutputs([
        'experiments/repro.mjs',
        'docs/case-studies/notes.md',
        'src/MyPackage/Calculator.cs',
      ]),
    ).toEqual({ 'any-code-changed': 'true' });
  });
});

test.each([
  'scripts/prepare_nuget.py',
  'csharp/Directory.Build.targets',
  'build/new.unknown',
  'src/new-input',
])('checks %s without expanding fragment policy', (file) => {
  expect(detectChangeOutputs([file])['any-code-changed']).toBe('true');
  expect(requiresChangeset([file])).toBe(false);
  expect(requiresChangeset([file, 'src/Program.cs'])).toBe(true);
});
