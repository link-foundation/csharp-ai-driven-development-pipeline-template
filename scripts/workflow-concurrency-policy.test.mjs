import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const synchronize =
  "github.event_name == 'pull_request' && github.event.action == 'synchronize'";
// Only synchronize events share a PR ref. Pushes share only their commit SHA.
// Dispatch, ready-for-review, and scheduled events each keep their run ID.
const checkScope = `\${{ (${synchronize} && github.ref) || (github.event_name == 'push' && github.sha) || github.run_id }}`;
const cancelSuperseded = `\${{ ${synchronize} }}`;

const workflows = {
  'release.yml': {
    'detect-changes': 'detect-changes',
    'changeset-check': 'changeset-check',
    lint: 'lint',
    test: 'test-${{ matrix.os }}',
    'codecov-token': 'codecov-token',
    build: 'build',
    'release-preflight': 'release-preflight',
    'pipeline-status': 'pipeline-status',
  },
  'docs.yml': { build: 'build' },
  'links.yml': { 'link-checker': 'link-checker' },
  'security.yml': {
    codeql: 'codeql-${{ matrix.language }}',
    'dependency-review': 'dependency-review',
    audit: 'audit',
    'helper-checks': 'helper-checks',
    'artifact-upload': 'artifact-upload',
    'artifact-download': 'artifact-download',
    'security-status': 'security-status',
  },
  'workflows.yml': { actionlint: 'actionlint', zizmor: 'zizmor' },
};

for (const [file, checks] of Object.entries(workflows)) {
  test(`${file} preserves checks for distinct commits and runs`, () => {
    /** @type {Record<string, any>} */
    const workflow = Bun.YAML.parse(readFileSync(`.github/workflows/${file}`, 'utf8'));
    expect(workflow.concurrency).toBeUndefined();
    for (const [job, suffix] of Object.entries(checks)) {
      expect(workflow.jobs[job].concurrency, job).toEqual({
        group: `check-\${{ github.workflow }}-${checkScope}-${suffix}`,
        'cancel-in-progress': cancelSuperseded,
      });
    }
  });
}
