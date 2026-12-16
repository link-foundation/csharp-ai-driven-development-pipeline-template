import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { makeZip } from '../experiments/issue-82/zip-fixture.mjs';

/** @returns {any} */
const yaml = (file) => Bun.YAML.parse(readFileSync(file, 'utf8'));

test('raw transport retries missing IDs once, then requires original bytes', () => {
  const steps = yaml('.github/workflows/security.yml').jobs['artifact-download'].steps;
  const start = steps.findIndex((step) => step.id === 'first_download');
  const [first, wait, last, verify] = steps.slice(start);
  expect(first.uses).toStartWith('actions/download-artifact@');
  expect(first['continue-on-error']).toBe(true);
  expect(wait.if).toBe("steps.first_download.outcome == 'failure'");
  expect(wait.run).toBe('sleep 5');
  expect(last.if).toBe(wait.if);
  expect(last.uses).toBe(first.uses);
  expect(last.with).toEqual(first.with);
  expect(last.env).toEqual({ NODE_OPTIONS: '--throw-deprecation' });
  expect(last['continue-on-error']).toBeUndefined();
  expect(verify.run.indexOf('sha256sum --check')).toBeLessThan(
    verify.run.indexOf('zip-archive.mjs'),
  );
  const zip = makeZip([{ name: 'probe.txt', bytes: 'artifact integrity probe\n' }]);
  const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
  const replay = (archives) => {
    const selected = { id: 123, name: 'probe.zip' };
    for (const step of [first, last]) {
      expect(step.with.name).toBe(selected.name);
      const bytes = archives.shift()?.get(selected.id);
      if (!bytes && step['continue-on-error']) continue;
      if (!bytes) throw Error('missing');
      if (digest(bytes) !== digest(zip)) throw Error('digest');
      return bytes;
    }
  };
  const available = new Map([[123, zip]]);
  expect(replay([new Map(), available])).toBe(zip);
  expect(() => replay([new Map(), new Map(), available])).toThrow('missing');
  expect(() => replay([new Map(), new Map([[123, Buffer.from('bad')]])])).toThrow(
    'digest',
  );
});

test('Bun retries missing outputs even on success and checks the actual executable', () => {
  const [first, wait, last, verify] = yaml('.github/actions/setup-bun/action.yml').runs
    .steps;
  expect(first['continue-on-error']).toBe(true);
  expect(wait.if).toBe("steps.first.outputs.bun-path == ''");
  expect(wait.run).toBe('sleep 5');
  expect(last.if).toBe(wait.if);
  expect(last.uses).toBe(first.uses);
  expect(last.with).toEqual(first.with);
  expect(last['continue-on-error']).toBeUndefined();
  const check = (path) =>
    spawnSync('bash', ['-e', '-c', verify.run], {
      env: { ...process.env, MANIFEST: 'package.json', BUN_EXECUTABLE: path },
    }).status;
  expect(check(process.execPath)).toBe(0);
  expect(check('')).not.toBe(0);
  expect(check('node')).not.toBe(0);
});
