import { test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { DEFAULT_FRAMEWORK } from './smoke-test-nuget-package.mjs';
import { workflowFiles } from './action-pins.mjs';

const read = (file) => readFileSync(file, 'utf8');

test('package consumer smoke test uses the library target framework', () => {
  const target = read('Directory.Build.props').match(
    /<TargetFramework>([^<]+)<\/TargetFramework>/,
  )[1];
  expect(DEFAULT_FRAMEWORK).toBe(target);
});

test('Node and Bun requirements match the toolchain selected by CI', () => {
  const pkg = JSON.parse(read('package.json'));
  expect(pkg.engines.node).toBe(`>=${read('.node-version').trim()}`);
  expect(pkg.packageManager).toMatch(/^bun@\d+\.\d+\.\d+$/);
  expect(pkg.engines.bun).toBe(`>=${pkg.packageManager.slice(4)}`);
  const expectedVersionFiles = new Map([
    [
      '.github/workflows/release.yml',
      '${{ steps.csharp_layout.outputs.root }}/package.json',
    ],
    ['.github/workflows/security.yml', 'package.json'],
  ]);
  for (const file of workflowFiles()) {
    /** @type {Record<string, any>} */
    const config = Bun.YAML.parse(read(file));
    const steps = [
      ...(config.runs?.steps ?? []),
      ...Object.values(config.jobs ?? {}).flatMap((job) => job.steps ?? []),
    ];
    const setupSteps = steps.filter(
      (step) => step.uses === '$/.github/actions/setup-bun',
    );
    if (expectedVersionFiles.has(file)) expect(setupSteps.length).toBeGreaterThan(0);
    for (const step of setupSteps) {
      expect(step.with?.['bun-version']).toBeUndefined();
      expect(step.with?.['bun-version-file']).toBe(
        expectedVersionFiles.get(file) ?? 'package.json',
      );
    }
  }
});

test('documentation restores its committed local tool and validates toolchain changes', () => {
  const workflow = read('.github/workflows/docs.yml');
  expect(workflow).toContain('run: dotnet tool restore');
  expect(workflow).toContain('run: python scripts/docfx.py docfx.json -o _site');
  const manifest = JSON.parse(read('.config/dotnet-tools.json'));
  expect(manifest.tools.docfx.version).toMatch(/^\d+\.\d+\.\d+$/);
  /** @type {Record<string, any>} */
  const dependabot = Bun.YAML.parse(read('.github/dependabot.yml'));
  expect(
    dependabot.updates.find((update) => update['package-ecosystem'] === 'nuget')
      .directories,
  ).toContain('/.config');
  /** @type {Record<string, any>} */
  const config = Bun.YAML.parse(workflow);
  for (const event of ['push', 'pull_request'])
    for (const file of [
      'global.json',
      'Directory.Build.props',
      '.config/dotnet-tools.json',
      'scripts/docfx.py',
      'scripts/test_docfx.py',
      '.python-version',
    ])
      expect(config.on[event].paths).toContain(file);
});

test('Dependabot updates coupled CodeQL actions together', () => {
  /** @type {Record<string, any>} */
  const config = Bun.YAML.parse(read('.github/dependabot.yml'));
  const actions = config.updates.find(
    (update) => update['package-ecosystem'] === 'github-actions',
  );
  expect(actions.groups.codeql.patterns).toEqual(['github/codeql-action/*']);
});
