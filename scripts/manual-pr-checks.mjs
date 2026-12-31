import { setTimeout as sleep } from 'node:timers/promises';
import { createGitHubClient } from './runner-acquisition.mjs';

export async function checkManualPR({
  api,
  repo,
  number,
  sha,
  wait = (ms) => sleep(ms),
}) {
  if (!/^[1-9]\d*$/.test(number) || !/^[a-f0-9]{40}$/i.test(sha))
    throw Error('Missing manual PR number or head SHA');
  const label = `PR #${number} at ${sha}`;
  // The generated Markdown fragment triggers the link checker as well.
  const expected = ['CI/CD Pipeline', 'Security', 'Workflows', 'Broken Link Checker'];
  let missing = expected;
  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt) await wait(5000);
    const { workflow_runs: runs, total_count: total } = await api(
      `repos/${repo}/actions/runs?event=pull_request&head_sha=${sha}&per_page=100`,
    );
    const matching = runs.filter(
      (run) =>
        run.head_sha === sha &&
        (!run.pull_requests?.length ||
          run.pull_requests.some((pr) => String(pr.number) === number)),
    );
    if (
      matching.some(
        (run) =>
          run.conclusion === 'action_required' || run.status === 'action_required',
      )
    )
      throw Error(
        `${label} needs approval. Review the changes and select Approve workflows to run.`,
      );
    if (total > runs.length)
      throw Error(
        `${label} has incomplete validation results. Inspect Actions before merging.`,
      );
    missing = expected.filter((name) => !matching.some((run) => run.name === name));
    if (!missing.length)
      return `${label} has registered validation. Wait for required checks to pass before merging.`;
  }
  throw Error(
    `${label} is missing expected validation for ${missing.join(', ')}. Inspect Actions and approve pending workflows before merging.`,
  );
}

if (import.meta.main) {
  const api = createGitHubClient({
    token: process.env.GH_TOKEN,
    apiUrl: process.env.GITHUB_API_URL,
  });
  try {
    console.log(
      await checkManualPR({
        api,
        repo: process.env.GITHUB_REPOSITORY,
        number: process.env.PR_NUMBER,
        sha: process.env.PR_SHA,
      }),
    );
  } catch (error) {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  }
}
