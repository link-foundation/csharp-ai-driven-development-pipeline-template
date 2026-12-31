#!/usr/bin/env node

/**
 * Detect code changes for CI/CD pipeline
 *
 * This script detects what types of files have changed between two commits
 * and outputs the results for use in GitHub Actions workflow conditions.
 *
 * Key behavior:
 * - For PRs: compares PR head against base branch
 * - For pushes: compares the previous tip against the pushed tip
 * - Excludes certain folders and file types from "code changes" detection
 *
 * Excluded from code changes (don't require changesets):
 * - Markdown files (*.md) in any folder
 * - .changeset/ folder (changeset metadata)
 * - docs/ folder (documentation)
 * - dev/log/ folder (development logs)
 * - experiments/ folder (experimental scripts)
 * - examples/ folder (example scripts)
 *
 * Usage:
 *   bun run scripts/detect-code-changes.mjs
 *
 * Environment variables (set by GitHub Actions):
 *   - GITHUB_EVENT_NAME: 'pull_request' or 'push'
 *   - GITHUB_BASE_SHA: Base commit SHA for PR or previous push tip
 *   - GITHUB_HEAD_SHA: Head commit SHA for PR or push
 *
 * Outputs (written to GITHUB_OUTPUT):
 *   - changeset-required: whether the existing release fragment policy applies
 *   - any-code-changed: 'true' if any code files changed after applying the exclusion policy
 */

import { execFileSync } from 'child_process';
import { appendFileSync } from 'fs';
import { printUntrusted } from './print-untrusted.mjs';

const CSHARP_ROOT = String(process.env.CSHARP_ROOT ?? '')
  .trim()
  .replaceAll('\\', '/')
  .replace(/\/+$/u, '');

function prefixCsharpRoot(folder) {
  return CSHARP_ROOT && CSHARP_ROOT !== '.' ? `${CSHARP_ROOT}/${folder}` : folder;
}

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' });
}

/**
 * Write output to GitHub Actions output file
 * @param {string} name - Output name
 * @param {string} value - Output value
 */
function setOutput(name, value) {
  const outputFile = process.env.GITHUB_OUTPUT;
  if (outputFile) {
    appendFileSync(outputFile, `${name}=${value}\n`);
  }
  console.log(`${name}=${value}`);
}

/**
 * Get the list of changed files between two commits
 * @returns {string[]} Array of changed file paths
 */
export function getChangedFiles() {
  const base = process.env.GITHUB_BASE_SHA || '';
  const head = process.env.GITHUB_HEAD_SHA || '';
  if (![base, head].every((sha) => /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(sha)))
    throw Error('Invalid or missing commit identity');
  if (process.env.GITHUB_EVENT_NAME === 'push' && /^0+$/.test(base))
    return git(['ls-tree', '-rz', '--name-only', head]).split('\0').filter(Boolean);
  try {
    git(['cat-file', '-e', base]);
  } catch {
    git(['fetch', 'origin', base]);
  }
  // Preserve deleted paths on moves, whitespace and embedded newlines.
  return git(['diff', '--no-renames', '--name-only', '-z', base, head, '--'])
    .split('\0')
    .filter(Boolean);
}

/**
 * Check if a file should be excluded from code changes detection
 * @param {string} filePath - The file path to check
 * @returns {boolean} True if the file should be excluded
 */
export function isExcludedFromCodeChanges(filePath) {
  // Exclude markdown files in any folder
  if (filePath.endsWith('.md')) {
    return true;
  }

  // Exclude specific folders from code changes
  const excludedFolders = [
    '.changeset/',
    'docs/',
    'dev/log/',
    'experiments/',
    'examples/',
    prefixCsharpRoot('.changeset/'),
    prefixCsharpRoot('docs/'),
    prefixCsharpRoot('dev/log/'),
    prefixCsharpRoot('experiments/'),
    prefixCsharpRoot('examples/'),
  ];

  for (const folder of excludedFolders) {
    if (filePath.startsWith(folder)) {
      return true;
    }
  }

  return false;
}

/**
 * Compute the outputs used by change-gated workflow jobs.
 * @param {string[]} changedFiles - Changed repository-relative paths
 * @returns {{ 'any-code-changed': string }} GitHub Actions output values
 */
export function detectChangeOutputs(changedFiles) {
  const includedFiles = changedFiles.filter((file) => !isExcludedFromCodeChanges(file));
  return { 'any-code-changed': String(includedFiles.length > 0) };
}

// Preserve the existing release fragment policy independently of validation.
export function requiresChangeset(changedFiles) {
  const includedFiles = changedFiles.filter((file) => !isExcludedFromCodeChanges(file));
  const codePattern =
    /\.(cs|csproj|sln|props|mjs|js|ts|sh|json|yml|yaml|toml|lock)$|\.github\/workflows\//;
  const toolchainPattern =
    /(?:^|\/)(?:\.(?:node|python)-version|requirements-dev\.(?:in|txt))$/;
  return includedFiles.some(
    (file) => codePattern.test(file) || toolchainPattern.test(file),
  );
}

/**
 * Main function to detect changes
 */
function detectChanges() {
  console.log('Detecting file changes for CI/CD...\n');

  const changedFiles = getChangedFiles();

  console.log('Changed files:');
  if (changedFiles.length === 0) {
    console.log('  (none)');
  } else {
    changedFiles.forEach((file) => printUntrusted(`  ${JSON.stringify(file)}`));
  }
  console.log('');

  // Apply the exclusion policy before computing every job-gating output.
  const codeChangedFiles = changedFiles.filter(
    (file) => !isExcludedFromCodeChanges(file),
  );

  console.log('\nFiles considered as code changes:');
  if (codeChangedFiles.length === 0) {
    console.log('  (none)');
  } else {
    codeChangedFiles.forEach((file) => printUntrusted(`  ${JSON.stringify(file)}`));
  }
  console.log('');

  const outputs = detectChangeOutputs(changedFiles);
  setOutput('changeset-required', String(requiresChangeset(changedFiles)));
  setOutput('any-code-changed', outputs['any-code-changed']);

  console.log('\nChange detection completed.');
}

// Run the detection
if (import.meta.main) {
  detectChanges();
}
