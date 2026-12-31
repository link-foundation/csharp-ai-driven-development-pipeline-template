/** @type {import('./process-types.js').Fetch} */
const request = fetch;
/** Credential selection is separate from proof of package authorization. */
export const NUGET_AUTH_HINT =
  'Renew NUGET_API_KEY with push permission and the correct package owner/glob, or configure NuGet trusted publishing and set the NUGET_USER repository variable.';

export function selectNugetCredential({
  oidcOutcome = 'skipped',
  oidcKey = '',
  apiKey = '',
} = {}) {
  if (oidcOutcome === 'success' && oidcKey)
    return {
      method: 'trusted-publishing',
      key: oidcKey,
      reason: 'Official NuGet/login exchange succeeded.',
    };
  const reason =
    oidcOutcome === 'failure'
      ? 'Official NuGet/login exchange failed; inspect its sanitized diagnostics.'
      : 'Trusted publishing unavailable: configure NUGET_USER and an exact publisher policy.';
  if (apiKey) return { method: 'token-fallback', key: apiKey, reason };
  return {
    method: 'none',
    key: '',
    reason: `${reason} No NUGET_API_KEY fallback is configured. ${NUGET_AUTH_HINT}`,
  };
}

export async function checkNugetAuthentication({
  oidcOutcome = 'skipped',
  oidcKey = '',
  apiKey = '',
  packageId = '',
  nugetUser: _nugetUser = '',
  publishedVersion = '',
  fetchImpl = request,
} = {}) {
  const selected = selectNugetCredential({ oidcOutcome, oidcKey, apiKey });
  const result = {
    auth: selected.method,
    authenticated: 'unknown',
    authorized: 'unknown',
  };
  if (selected.method === 'none')
    return { ...result, status: 'failed', detail: selected.reason };
  if (selected.method === 'trusted-publishing') {
    return {
      ...result,
      status: 'ok',
      authenticated: true,
      detail:
        'Official OIDC exchange authenticated the workflow. Exact package push authorization is unverified until publication.',
    };
  }
  if (!packageId)
    return {
      ...result,
      status: 'unknown',
      detail: `${selected.reason} Package identity unresolved; cannot probe fallback.`,
    };
  try {
    const id = encodeURIComponent(packageId);
    const endpoint = publishedVersion
      ? `verifykey/${id}/${encodeURIComponent(publishedVersion)}`
      : `package/create-verification-key/${id}`;
    const response = await fetchImpl(`https://www.nuget.org/api/v2/${endpoint}`, {
      method: publishedVersion ? 'GET' : 'POST',
      redirect: 'error',
      headers: { 'X-NuGet-ApiKey': apiKey },
      ...(publishedVersion ? {} : { body: '' }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) {
      await response.body?.cancel?.();
      return {
        ...result,
        status: [401, 403].includes(response.status) ? 'failed' : 'unknown',
        authenticated:
          response.status === 401 ? false : response.status === 403 ? true : 'unknown',
        authorized: response.status === 403 ? false : 'unknown',
        detail: `${selected.reason} Fallback verification HTTP ${response.status}. ${
          response.status === 401
            ? 'NUGET_API_KEY is not accepted (invalid, expired or revoked).'
            : response.status === 403
              ? 'NUGET_API_KEY authenticates but has no push scope.'
              : 'Verification unavailable; push authorization remains unknown.'
        } x-nuget-warning: ${JSON.stringify((response.headers?.get?.('x-nuget-warning') ?? '').replaceAll(apiKey, '[redacted]'))}. ${NUGET_AUTH_HINT}`,
      };
    }
    if (publishedVersion)
      return {
        ...result,
        status: 'ok',
        authenticated: true,
        authorized: true,
        detail: 'NuGet verified the original fallback key for the indexed package.',
      };
    const payload = await response.json();
    if (typeof payload.Key !== 'string' || !payload.Key)
      return {
        ...result,
        status: 'unknown',
        detail:
          'NuGet returned no verification key; authentication remains unverified.',
      };
    return {
      ...result,
      status: 'unknown',
      authenticated: true,
      detail: `${selected.reason} Fallback key validity checked. A derived verification key does not prove the original key package glob; publication must enforce push authorization.`,
    };
  } catch {
    return {
      ...result,
      status: 'unknown',
      detail:
        'Fallback verification unavailable or malformed; authentication and push authorization remain unverified.',
    };
  }
}
