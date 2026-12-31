#!/usr/bin/env node
/**
 * Recognise jobs that GitHub never handed to a hosted runner (issue #96).
 *
 * When hosted capacity runs out (usually macOS arm64), GitHub gives up on a
 * queued job with the annotation "The job was not acquired by Runner of type
 * hosted even after multiple attempts". The job ends `cancelled` (sometimes
 * `failure`) with no runner and no steps: no code ran, yet the release gate
 * and the terminal status gate see an ordinary failed job.
 *
 * "No runner and no steps" alone is not enough evidence. A job that job-level
 * concurrency cancels while it is still queued looks identical in the jobs API
 * (run 41299533544, `Detect Changes`: cancelled, runner_name "", 0 steps) and
 * only its annotation, "Canceling since a higher priority waiting request ...
 * exists", tells the two apart. So a job counts as unacquired only when it is
 * runnerless *and* its check run carries the not-acquired annotation.
 *
 * CLI (used by .github/workflows/rerun-infrastructure-failures.yml):
 *   node scripts/runner-acquisition.mjs rerun
 * Environment: GH_TOKEN, REPO (owner/name), RUN_ID, optional DRY_RUN=true,
 * MAX_ATTEMPTS (default 3) and GITHUB_API_URL.
 */
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { fetchWithRetries } from './fetch-with-retries.mjs';

/** @type {import('./process-types.js').Fetch} */
const request = fetch;

export const NOT_ACQUIRED = 'was not acquired by Runner';
/** Attempt 1 plus at most two automatic reruns. */
export const MAX_ATTEMPTS = 3;
const FAILED = ['cancelled', 'failure', 'timed_out'];

/** A finished job that never reached a runner and never ran a step. */
export function isRunnerless(job) {
  return (
    job?.status === 'completed' &&
    ['cancelled', 'failure'].includes(job.conclusion) &&
    !job.runner_name &&
    Array.isArray(job.steps) &&
    job.steps.length === 0 &&
    !job.runner_id
  );
}

/** Jobs that are runnerless and annotated as not acquired by a hosted runner. */
export function unacquiredJobs(jobs, annotationsById) {
  return jobs.filter(
    (job) =>
      isRunnerless(job) &&
      (annotationsById.get(job.id) ?? []).some((annotation) =>
        String(annotation?.message ?? '').includes(NOT_ACQUIRED),
      ),
  );
}

/** Finished jobs that did not succeed (used to surface non-blocking legs). */
export function failedJobs(jobs) {
  return jobs.filter(
    (job) => job?.status === 'completed' && FAILED.includes(job.conclusion),
  );
}

const gates = {
  'Pipeline Status': {
    step: 'Check aggregate pipeline status',
    dependencies: {
      'detect-changes': 'Detect Changes',
      'changeset-check': 'Changeset Validation',
      lint: 'Lint and Format Check',
      test: 'Test',
      build: 'Build Package',
      'codecov-token': 'Check Codecov token',
      'release-preflight': 'Release Preflight',
      release: 'Release',
      'instant-release': 'Instant Release',
      'changeset-pr': 'Create Changeset PR',
    },
  },
  'Security Status': {
    step: 'Require every expected security result',
    dependencies: {
      codeql: 'CodeQL',
      audit: 'Full Dependency Audit',
      'helper-checks': 'Helper Checks',
      'artifact-upload': 'Artifact Upload Probe',
      'artifact-download': 'Artifact Download Probe',
      'dependency-review': 'Dependency Review',
    },
  },
};

function failedGate(job) {
  const gate = Object.hasOwn(gates, job.name) && gates[job.name];
  if (!gate || job.conclusion !== 'failure' || !Array.isArray(job.steps)) return false;
  const errors = job.steps.filter(
    (step) => !['success', 'skipped'].includes(step.conclusion),
  );
  return (
    errors.length === 1 &&
    errors[0].name === gate.step &&
    errors[0].conclusion === 'failure'
  );
}

function propagated(job, annotations, unacquired) {
  if (!failedGate(job)) return false;
  return annotations.some(({ message }) => {
    const match = /^Required job ([a-z-]+): (failure|cancelled)$/.exec(message);
    if (!match) return false;
    const name = gates[job.name].dependencies[match[1]];
    return (
      name &&
      unacquired.some((lost) => lost.name === name || lost.name.startsWith(name + ' ('))
    );
  });
}

/**
 * Decide what to do with a completed run.
 * @returns {{ action: 'nothing' | 'rerun' | 'give-up', reason: string }}
 */
export function decideRerun({
  run,
  latestRunId,
  jobs,
  annotations = new Map(),
  unacquired,
  maxAttempts = MAX_ATTEMPTS,
}) {
  if (run.status !== 'completed' || run.conclusion !== 'failure')
    return {
      action: 'nothing',
      reason: `run is ${run.status}/${run.conclusion ?? 'pending'}, not a completed failure`,
    };
  if (latestRunId !== run.id)
    return {
      action: 'nothing',
      reason: `run ${latestRunId} superseded it on the same branch and event`,
    };
  if (!unacquired.length)
    return {
      action: 'nothing',
      reason: `no confirmed runner acquisition failure in attempt ${run.run_attempt}`,
    };
  const unexplained = jobs.find(
    (job) =>
      job.status !== 'completed' ||
      (!['success', 'skipped'].includes(job.conclusion) &&
        !unacquired.some((lost) => lost.id === job.id) &&
        !propagated(job, annotations.get(job.id) ?? [], unacquired)),
  );
  if (unexplained)
    return {
      action: 'nothing',
      reason: `unexplained ${unexplained.conclusion} in ${unexplained.name}`,
    };
  const names = unacquired.map((job) => job.name).join(', ');
  if (run.run_attempt >= maxAttempts)
    return {
      action: 'give-up',
      reason: `${names} found no hosted runner in ${run.run_attempt} attempts`,
    };
  return {
    action: 'rerun',
    reason: `${names} found no hosted runner in attempt ${run.run_attempt}`,
  };
}

export function createGitHubClient({
  token,
  fetchImpl = request,
  apiUrl = 'https://api.github.com',
  retry = {},
}) {
  if (!token) throw Error('GH_TOKEN is required to read workflow jobs');
  return async function api(path, { method = 'GET' } = {}) {
    const response = await fetchWithRetries(
      `${apiUrl}/${path}`,
      {
        method,
        headers: {
          accept: 'application/vnd.github+json',
          authorization: `Bearer ${token}`,
          'x-github-api-version': '2022-11-28',
        },
      },
      fetchImpl,
      method === 'GET' ? retry : { attempts: 1 },
    );
    if (!response.ok)
      throw Error(`GitHub API ${method} ${path}: HTTP ${response.status}`);
    return response.status === 204 || method !== 'GET' ? null : response.json();
  };
}

export async function listAttemptJobs(api, repo, runId, attempt) {
  const jobs = [];
  let total;
  const ids = new Set();
  for (let page = 1; page <= 10; page++) {
    const body = await api(
      `repos/${repo}/actions/runs/${runId}/attempts/${attempt}/jobs?per_page=100&page=${page}`,
    );
    total ??= body.total_count;
    if (
      !Number.isSafeInteger(total) ||
      total < 0 ||
      total !== body.total_count ||
      !Array.isArray(body.jobs) ||
      body.jobs.length > 100
    )
      throw Error('Invalid attempt jobs page');
    for (const job of body.jobs) {
      if (!Number.isSafeInteger(job?.id) || job.id <= 0 || ids.has(job.id))
        throw Error('Invalid or duplicate job ID');
      ids.add(job.id);
      jobs.push(job);
    }
    if (jobs.length === total) return jobs;
    if (jobs.length > total || body.jobs.length < 100) break;
  }
  throw Error('Incomplete attempt jobs');
}

async function listCheckRunAnnotations(api, repo, checkRunId) {
  const path = `repos/${repo}/check-runs/${checkRunId}/annotations`;
  const pageSize = 100;
  const annotations = [];
  for (let page = 1; page <= 10; page++) {
    const items = await api(`${path}?per_page=${pageSize}&page=${page}`);
    if (!Array.isArray(items) || items.length > pageSize)
      throw Error(
        `Expected an array of annotations (up to ${pageSize}) for ${path}, page ${page}`,
      );
    annotations.push(...items);
    if (items.length < pageSize) return annotations;
  }
  throw Error(`Annotation pagination limit reached for ${path} after 10 full pages`);
}

/** Read one attempt and return its jobs plus the unacquired subset. */
export async function inspectAttempt(api, repo, runId, attempt) {
  const jobs = await listAttemptJobs(api, repo, runId, attempt);
  const annotations = new Map();
  for (const job of jobs.filter((job) => isRunnerless(job) || failedGate(job)))
    annotations.set(job.id, await listCheckRunAnnotations(api, repo, job.id));
  return { jobs, annotations, unacquired: unacquiredJobs(jobs, annotations) };
}

export async function rerunInfrastructureFailures({
  api,
  repo,
  runId,
  dryRun = false,
  maxAttempts = MAX_ATTEMPTS,
  log = console.log,
}) {
  if (!/^[A-Za-z0-9-]+\/(?!\.\.?$)[\w.-]+$/.test(repo ?? ''))
    throw Error(`Invalid repository: ${repo}`);
  if (!/^\d+$/.test(String(runId ?? ''))) throw Error(`Invalid run id: ${runId}`);
  const run = await api(`repos/${repo}/actions/runs/${runId}`);
  const latest = async () =>
    (
      await api(
        `repos/${repo}/actions/workflows/${run.workflow_id}/runs?branch=${encodeURIComponent(
          run.head_branch ?? '',
        )}&event=${encodeURIComponent(run.event ?? '')}&per_page=1`,
      )
    ).workflow_runs?.[0]?.id;
  const latestRunId = await latest();
  const inspection =
    run.status === 'completed' && run.conclusion === 'failure'
      ? await inspectAttempt(api, repo, run.id, run.run_attempt)
      : { jobs: [], unacquired: [] };
  const decision = decideRerun({
    run,
    latestRunId,
    ...inspection,
    maxAttempts,
  });
  if (decision.action === 'nothing') {
    log(`Leaving run ${run.id} as it is: ${decision.reason}.`);
  } else if (decision.action === 'give-up') {
    log(
      `::error title=Hosted runner not acquired::${decision.reason}. GitHub's runner capacity is outside this repository; rerun later with \`gh run rerun ${run.id} --failed --repo ${repo}\`.`,
    );
  } else {
    log(
      `::warning title=Hosted runner not acquired::${decision.reason}; rerunning the failed jobs and the jobs that waited for them.`,
    );
    if (dryRun) log('DRY_RUN=true: not requesting the rerun.');
    else {
      const live = await api(`repos/${repo}/actions/runs/${run.id}`);
      if (
        live.id !== run.id ||
        live.run_attempt !== run.run_attempt ||
        live.status !== 'completed' ||
        live.conclusion !== 'failure' ||
        (await latest()) !== run.id
      ) {
        log('Attempt changed or superseded during inspection. Skipping retry.');
        return { action: 'nothing', reason: 'stale attempt' };
      }
      await api(`repos/${repo}/actions/runs/${run.id}/rerun-failed-jobs`, {
        method: 'POST',
      });
    }
  }
  return decision;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  if (process.argv[2] !== 'rerun') {
    console.error('Usage: node scripts/runner-acquisition.mjs rerun');
    process.exit(2);
  }
  const api = createGitHubClient({
    token: process.env.GH_TOKEN,
    apiUrl: process.env.GITHUB_API_URL || undefined,
  });
  const decision = await rerunInfrastructureFailures({
    api,
    repo: process.env.REPO,
    runId: process.env.RUN_ID,
    dryRun: process.env.DRY_RUN === 'true',
    maxAttempts: Number(process.env.MAX_ATTEMPTS || MAX_ATTEMPTS),
  });
  if (decision.action === 'give-up') process.exitCode = 1;
}
