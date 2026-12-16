import { describe, expect, test } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT_PATH = path.join(HERE, 'version-and-commit.mjs');

function git(args, cwd) {
  execFileSync('git', args, { cwd, stdio: 'pipe', encoding: 'utf-8' });
}

function setupRepo({ startingVersion, changesetBump, csharpRoot = '.' }) {
  const root = mkdtempSync(path.join(tmpdir(), 'version-and-commit-'));
  const remote = path.join(root, 'remote.git');
  const repo = path.join(root, 'repo');
  const packageRoot = csharpRoot === '.' ? repo : path.join(repo, csharpRoot);
  mkdirSync(repo);

  // Initialize a bare remote so `git push` succeeds without network access.
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', remote]);

  git(['init', '-q', '-b', 'main'], repo);
  git(['config', 'user.email', 'test@example.com'], repo);
  git(['config', 'user.name', 'Test User'], repo);
  git(['config', 'commit.gpgsign', 'false'], repo);
  git(['config', 'tag.gpgsign', 'false'], repo);
  git(['remote', 'add', 'origin', remote], repo);
  git(['commit', '--allow-empty', '-q', '-m', 'init'], repo);

  if (csharpRoot !== '.') {
    mkdirSync(path.join(repo, 'js'), { recursive: true });
    writeFileSync(path.join(repo, 'js', 'package.json'), '{}\n');
  }

  mkdirSync(path.join(packageRoot, 'src', 'MyPackage'), { recursive: true });
  writeFileSync(
    path.join(packageRoot, 'src', 'MyPackage', 'MyPackage.csproj'),
    `<Project Sdk="Microsoft.NET.Sdk">\n  <PropertyGroup>\n    <Version>${startingVersion}</Version>\n  </PropertyGroup>\n</Project>\n`,
  );

  mkdirSync(path.join(packageRoot, '.changeset'), { recursive: true });
  if (changesetBump) {
    writeFileSync(
      path.join(packageRoot, '.changeset', 'feature.md'),
      `---\n'MyPackage': ${changesetBump}\n---\n\nAdd a feature\n`,
    );
  }

  git(['add', '-A'], repo);
  git(['commit', '-q', '-m', 'snapshot'], repo);
  git(['push', '-q', '-u', 'origin', 'main'], repo);

  return { packageRoot, repo, root };
}

function runScript(repo, extraArgs = ['--mode', 'changeset']) {
  const outputFile = path.join(repo, 'gh-output.txt');
  writeFileSync(outputFile, '');

  const bin = path.join(repo, 'bin');
  mkdirSync(bin);
  writeFileSync(
    path.join(bin, 'dotnet'),
    `#!/bin/sh
echo "$1" >> calls
if [ "$1" = msbuild ]; then
  version=$(sed -n 's|.*<Version>\\(.*\\)</Version>.*|\\1|p' "$2")
  [ ! -f stale ] || version=0.0.0
  printf '{"Properties":{"Version":"%s","PackageVersion":"%s"}}' "$version" "$version"
fi
if [ "$1" = test ]; then
  [ ! -f retag ] || git tag -f v2.4.0 HEAD^
  [ ! -f fail ] || exit 1
fi
`,
    { mode: 0o755 },
  );
  const result = spawnSync('bun', ['run', SCRIPT_PATH, ...extraArgs], {
    cwd: repo,
    env: {
      ...process.env,
      PATH: bin + path.delimiter + process.env.PATH,
      GITHUB_OUTPUT: outputFile,
    },
    encoding: 'utf-8',
  });

  const outputs = Object.fromEntries(
    readFileSync(outputFile, 'utf-8')
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const eq = line.indexOf('=');
        return [line.slice(0, eq), line.slice(eq + 1)];
      }),
  );

  return {
    exitCode: result.status,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    outputs,
  };
}

describe('version-and-commit', () => {
  test('does not report already_released when the target tag is missing', () => {
    // Regression test for
    // https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/issues/9
    // Starting at 2.3.0 with a minor changeset should produce 2.4.0,
    // and the script must not claim 2.4.0 was already released.
    const { repo, root } = setupRepo({
      startingVersion: '2.3.0',
      changesetBump: 'minor',
    });
    try {
      const probe = spawnSync(
        'git',
        ['rev-parse', '--verify', '--quiet', 'refs/tags/v2.4.0'],
        { cwd: repo, encoding: 'utf-8' },
      );
      expect(probe.status).not.toBe(0);

      const { exitCode, outputs, stdout, stderr } = runScript(repo);

      expect({ exitCode, stdout, stderr }).toEqual({
        exitCode: 0,
        stdout: expect.any(String),
        stderr: expect.any(String),
      });
      expect(outputs.parent_sha).toBe(
        execFileSync('git', ['rev-parse', 'HEAD^'], {
          cwd: repo,
          encoding: 'utf8',
        }).trim(),
      );
      expect(outputs.generated_sha).toBe(
        execFileSync('git', ['rev-parse', 'HEAD'], {
          cwd: repo,
          encoding: 'utf8',
        }).trim(),
      );
      expect(readFileSync(path.join(repo, 'calls'), 'utf8').trim().split('\n')).toEqual(
        ['msbuild', 'restore', 'build', 'test'],
      );
      expect(outputs.already_released).not.toBe('true');
      expect(outputs.new_version).toBe('2.4.0');
      expect(outputs.version_committed).toBe('true');

      const csproj = readFileSync(
        path.join(repo, 'src', 'MyPackage', 'MyPackage.csproj'),
        'utf-8',
      );
      expect(csproj).toContain('<Version>2.4.0</Version>');

      const log = execFileSync('git', ['log', '--oneline'], {
        cwd: repo,
        encoding: 'utf-8',
      });
      expect(log).toContain('chore: release v2.4.0');

      const tagListing = execFileSync('git', ['tag', '-l', 'v2.4.0'], {
        cwd: repo,
        encoding: 'utf-8',
      }).trim();
      expect(tagListing).toBe('v2.4.0');
    } finally {
      rmSync(root, { force: true, recursive: true });
    }
  });

  test('rejects existing tags on a stale checkout', () => {
    const { repo, root } = setupRepo({
      startingVersion: '2.3.0',
      changesetBump: 'minor',
    });
    try {
      git(['tag', 'v2.4.0'], repo);

      const { exitCode, outputs } = runScript(repo);

      expect(exitCode).toBe(1);
      expect(outputs.new_version).toBeUndefined();
    } finally {
      rmSync(root, { force: true, recursive: true });
    }
  });

  test('uses cs_v release tags in a csharp subdirectory layout', () => {
    const { packageRoot, repo, root } = setupRepo({
      startingVersion: '2.3.0',
      changesetBump: 'minor',
      csharpRoot: 'csharp',
    });
    try {
      const { exitCode, outputs } = runScript(repo);

      expect(exitCode).toBe(0);
      expect(outputs.new_version).toBe('2.4.0');
      expect(outputs.release_tag).toBe('cs_v2.4.0');
      expect(outputs.version_committed).toBe('true');

      const csproj = readFileSync(
        path.join(packageRoot, 'src', 'MyPackage', 'MyPackage.csproj'),
        'utf-8',
      );
      expect(csproj).toContain('<Version>2.4.0</Version>');

      const log = execFileSync('git', ['log', '--oneline'], {
        cwd: repo,
        encoding: 'utf-8',
      });
      expect(log).toContain('chore: release cs_v2.4.0');

      const tagListing = execFileSync('git', ['tag', '-l', 'cs_v2.4.0'], {
        cwd: repo,
        encoding: 'utf-8',
      }).trim();
      expect(tagListing).toBe('cs_v2.4.0');
    } finally {
      rmSync(root, { force: true, recursive: true });
    }
  });
});

for (const marker of ['stale', 'retag', 'fail', 'unexpected']) {
  test(`rejects ${marker} before publishing either ref`, () => {
    const { root, repo } = setupRepo({
      startingVersion: '2.3.0',
      changesetBump: 'minor',
    });
    try {
      writeFileSync(path.join(repo, marker), '');
      if (marker === 'unexpected') git(['add', marker], repo);
      const remote = () =>
        execFileSync('git', ['ls-remote', 'origin'], { cwd: repo, encoding: 'utf8' });
      const before = remote();
      const result = runScript(repo);
      expect(result.exitCode).toBe(1);
      expect(result.outputs.version_committed).toBeUndefined();
      expect(remote()).toBe(before);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}

test('instant release stores shell substitutions as literal commit and tag text (issue #61)', () => {
  const { root, repo } = setupRepo({
    startingVersion: '2.3.0',
    changesetBump: 'minor',
  });
  try {
    const payload = '$(printf INJECTED >> injected.txt) "quotes" && `backticks`';
    const result = runScript(repo, [
      '--mode',
      'instant',
      '--bump-type',
      'patch',
      '--description',
      payload,
    ]);
    expect(result.exitCode).toBe(0);
    for (const ref of ['HEAD', 'v2.3.1']) {
      expect(
        execFileSync('git', ['cat-file', '-p', ref], { cwd: repo, encoding: 'utf8' }),
      ).toContain(payload);
    }
    expect(existsSync(path.join(repo, 'injected.txt'))).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
