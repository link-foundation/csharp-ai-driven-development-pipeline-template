import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { checkManualPR } from './manual-pr-checks.mjs';
const sha = 'a'.repeat(40);
const runs = ['CI/CD Pipeline', 'Security', 'Workflows', 'Broken Link Checker'].map(
  (name) => ({
    name,
    head_sha: sha,
    pull_requests: [{ number: 12 }],
  }),
);
function fixture(pages) {
  const calls = [];
  const api = async (path) => {
    calls.push(path);
    return { workflow_runs: pages.shift() ?? [] };
  };
  return {
    calls,
    check: () =>
      checkManualPR({ api, repo: 'org/pkg', number: '12', sha, wait: async () => {} }),
  };
}
test('waits for the exact head and PR validation to register', async () => {
  const { check, calls } = fixture([
    runs.map((run) => ({ ...run, head_sha: 'b'.repeat(40) })),
    runs.map((run) => ({ ...run, pull_requests: [{ number: 13 }] })),
    runs,
  ]);
  expect(await check()).toContain('registered');
  expect(calls).toHaveLength(3);
  expect(calls[0]).toContain(`event=pull_request&head_sha=${sha}`);
});
test('blocked or missing checks fail explicitly without approving anything', async () => {
  const blocked = fixture([
    [{ ...runs[0], conclusion: 'action_required', pull_requests: [] }],
  ]);
  await expect(blocked.check()).rejects.toThrow('Approve workflows to run');
  const missing = fixture(Array(5).fill(runs.slice(0, 2)));
  await expect(missing.check()).rejects.toThrow('missing expected validation');
  expect(missing.calls).toHaveLength(5);
});
test('manual release keeps approval instructions and restricts optional App permissions', () => {
  const job = /** @type {any} */ (
    Bun.YAML.parse(readFileSync('.github/workflows/release.yml', 'utf8'))
  ).jobs['changeset-pr'];
  const app = job.steps.find((step) => step.id === 'release_app');
  expect(app.with.repositories).toBe('${{ github.event.repository.name }}');
  expect(app.with['permission-contents']).toBe('write');
  expect(app.with['permission-pull-requests']).toBe('write');
  const pr = job.steps.find((step) => step.id === 'manual_pr');
  expect(pr.with.token).toContain(
    'steps.release_app.outputs.token || secrets.GITHUB_TOKEN',
  );
  expect(pr.with.body).toContain('Approve workflows to run');
  expect(job.permissions.actions).toBe('read');
  expect(job.steps.at(-1).env.PR_SHA).toContain(
    'manual_pr.outputs.pull-request-head-sha',
  );
  expect(job.steps.at(-1).env.PR_NUMBER).toContain(
    'manual_pr.outputs.pull-request-number',
  );
});
