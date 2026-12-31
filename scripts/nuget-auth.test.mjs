import { expect, test } from 'bun:test';
import { checkNugetAuthentication, selectNugetCredential } from './nuget-auth.mjs';

test('username alone is configuration, never authentication', async () => {
  expect(await checkNugetAuthentication({ nugetUser: 'publisher' })).toMatchObject({
    status: 'failed',
    auth: 'none',
    authenticated: 'unknown',
  });
});
for (const apiKey of ['', 'expired-secret']) {
  test(`successful official OIDC exchange never probes fallback ${apiKey ? '(invalid)' : '(absent)'}`, async () => {
    const result = await checkNugetAuthentication({
      nugetUser: 'publisher',
      oidcOutcome: 'success',
      oidcKey: 'temporary',
      apiKey,
      fetchImpl: async () => {
        throw Error('fallback must not run');
      },
    });
    expect(result).toMatchObject({
      status: 'ok',
      auth: 'trusted-publishing',
      authenticated: true,
      authorized: 'unknown',
    });
    expect(JSON.stringify(result)).not.toContain('temporary');
  });
}
for (const oidcOutcome of ['failure', 'skipped', 'success']) {
  test(`OIDC ${oidcOutcome} without a key selects deliberate token fallback`, () => {
    expect(selectNugetCredential({ oidcOutcome, apiKey: 'provided' })).toMatchObject({
      method: 'token-fallback',
      key: 'provided',
    });
  });
}
for (const status of [400, 401, 403, 500]) {
  test(`fallback probe HTTP ${status} preserves honest authentication/scope states`, async () => {
    const result = await checkNugetAuthentication({
      oidcOutcome: 'failure',
      apiKey: 'provided',
      packageId: 'Example.Package',
      fetchImpl: async () => ({ ok: false, status, body: { cancel: async () => {} } }),
    });
    expect(result.status).toBe([401, 403].includes(status) ? 'failed' : 'unknown');
    expect(result.authorized).toBe(status === 403 ? false : 'unknown');
    expect(result.authenticated).toBe(
      status === 401 ? false : status === 403 ? true : 'unknown',
    );
    expect(result.detail).not.toContain('provided');
  });
}
test('derived verification key cannot establish original push glob', async () => {
  let calls = 0;
  const result = await checkNugetAuthentication({
    apiKey: 'provided',
    packageId: 'Example.Package',
    fetchImpl: async () => {
      calls++;
      return { ok: true, json: async () => ({ Key: 'derived-secret' }) };
    },
  });
  expect(result).toMatchObject({
    status: 'unknown',
    authenticated: true,
    authorized: 'unknown',
    auth: 'token-fallback',
  });
  expect(calls).toBe(1);
  expect(result.detail).toContain('does not prove');
});
test('both methods unavailable fail with both remedies and redacted diagnostics', async () => {
  const result = await checkNugetAuthentication({ oidcOutcome: 'failure' });
  expect(result.status).toBe('failed');
  expect(result.detail).toContain('NUGET_API_KEY');
  expect(result.detail).toContain('NUGET_USER');
});

test('NuGet denial includes the safely quoted server warning without the API key', async () => {
  const result = await checkNugetAuthentication({
    apiKey: 'secret-value',
    packageId: 'Example',
    fetchImpl: async () => ({
      status: 403,
      ok: false,
      headers: { get: () => 'expired\nsecret-value' },
    }),
  });
  expect(result.detail).toContain('x-nuget-warning');
  expect(result.detail).toContain('expired\\n');
  expect(result.detail).not.toContain('secret-value');
  expect(result.detail).toContain('authenticates but has no push scope');
});

for (const status of [200, 401, 403, 404, 503]) {
  test(`existing ID checks the original key against an indexed version (HTTP ${status})`, async () => {
    const calls = [];
    const result = await checkNugetAuthentication({
      apiKey: 'fixture',
      packageId: 'Example.Package',
      publishedVersion: '1.0.0',
      fetchImpl: async (url, options) => {
        calls.push([url, options]);
        return options.method === 'POST'
          ? { ok: true, json: async () => ({ Key: 'temp' }) }
          : { ok: status === 200, status };
      },
    });
    expect(calls).toEqual([
      [
        'https://www.nuget.org/api/v2/verifykey/Example.Package/1.0.0',
        expect.objectContaining({
          method: 'GET',
          redirect: 'error',
          headers: { 'X-NuGet-ApiKey': 'fixture' },
        }),
      ],
    ]);
    expect(result.status).toBe(
      status === 200 ? 'ok' : [401, 403].includes(status) ? 'failed' : 'unknown',
    );
    expect(result.authorized).toBe(
      status === 200 ? true : status === 403 ? false : 'unknown',
    );
    expect(JSON.stringify(result)).not.toContain('fixture');
  });
}
