import { test, expect } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test.skipIf(process.platform !== 'linux')(
  'fresh uploader trust rejects both signer rotation and a corrupt signature',
  () => {
    const dir = mkdtempSync(join(tmpdir(), 'trust-'));
    try {
      const output = join(dir, 'output');
      execFileSync('bash', ['scripts/codecov-trust.sh'], {
        env: { ...process.env, RUNNER_TEMP: dir, GITHUB_OUTPUT: output },
      });
      const [home, path] = readFileSync(output, 'utf8')
        .trim()
        .split('\n')
        .map((line) => line.slice(line.indexOf('=') + 1));
      const env = { ...process.env, GNUPGHOME: home, PATH: path, LC_ALL: 'C' };
      const run = (...args) =>
        execFileSync('/usr/bin/gpg', ['--batch', ...args], {
          env,
          cwd: dir,
          encoding: 'utf8',
        });
      expect(run('--export-ownertrust')).toContain(
        '27034E7FDB850E0BBC2C62FF806BB28AED779869:6:',
      );
      run(
        '--homedir',
        dir,
        '--passphrase',
        '',
        '--quick-generate-key',
        'Rotation Test',
        'ed25519',
        'sign',
        '1d',
      );
      writeFileSync(join(dir, 'sums'), 'fixture');
      run('--homedir', dir, '--detach-sign', 'sums');
      run('--homedir', dir, '--verify', 'sums.sig', 'sums');
      execFileSync('/usr/bin/gpg', ['--batch', '--import'], {
        env,
        input: execFileSync('/usr/bin/gpg', ['--homedir', dir, '--export'], { env }),
      });
      const verify = () =>
        spawnSync('gpg', ['--verify', 'sums.sig', 'sums'], {
          env,
          cwd: dir,
          encoding: 'utf8',
        });
      const rotated = verify();
      expect(rotated.status).toBeGreaterThan(0);
      expect(rotated.stderr).toContain('Good signature');
      writeFileSync(join(dir, 'sums'), 'altered');
      const altered = verify();
      expect(altered.status).toBeGreaterThan(0);
      expect(altered.stderr).toContain('BAD signature');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

test('only the eligible upload receives signer trust and keeps built-in digest verification', () => {
  const steps = /** @type {any} */ (
    Bun.YAML.parse(readFileSync('.github/workflows/release.yml', 'utf8'))
  ).jobs.test.steps;
  const upload = steps.find((step) => step.uses?.startsWith('codecov/'));
  expect(steps.filter((step) => step.env?.GNUPGHOME)).toEqual([upload]);
  expect(upload.env.GNUPGHOME).toContain('codecov_trust.outputs.home');
  expect(upload.env.PATH).toContain('codecov_trust.outputs.path');
  expect(steps.find((step) => step.id === 'codecov_trust').if).toBe(upload.if);
  for (const input of ['skip_validation', 'binary', 'use_pypi'])
    expect(upload.with[input]).toBeUndefined();
});
