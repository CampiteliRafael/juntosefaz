const MAX_REQUEST_BODY_BYTES = 1_048_576;
const UPSTREAM_TIMEOUT_MS = 15_000;
const EXPOSED_API_ROUTES = new Map<string, string>([
  ['auth/csrf', 'GET'],
  ['auth/register', 'POST'],
  ['auth/login', 'POST'],
  ['auth/me', 'GET'],
  ['auth/logout', 'POST'],
  ['auth/sessions/close-others', 'POST'],
  ['admin/security/alerts', 'GET'],
  ['admin/refunds', 'GET'],
  ['admin/occurrence-assignees', 'GET'],
  ['service-requests', 'GET,POST'],
  ['proposals/mine', 'GET'],
  ['contracts/mine', 'GET'],
]);
const UUID_PATTERN =
  '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const PROVIDER_PROFILE_ROUTE = new RegExp(
  '^providers(?:/(?:me(?:/(?:activate|deactivate))?|' + UUID_PATTERN + '))?$',
  'i',
);
const SERVICE_REQUEST_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}(?:/(cancel|proposals))?$`,
  'i',
);
const SERVICE_REQUEST_ATTACHMENT_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}/attachments/${UUID_PATTERN}$`,
  'i',
);
const PROPOSAL_ROUTE = new RegExp(
  `^proposals/${UUID_PATTERN}(?:/(withdraw|reject|accept))?$`,
  'i',
);
const ADMIN_ACCOUNT_ROUTE = new RegExp(
  `^admin/accounts/${UUID_PATTERN}/(block|unblock)$`,
  'i',
);
const CONTRACT_ACTION_ROUTE = new RegExp(
  `^contracts/${UUID_PATTERN}/(?:service-completed|payments/(?:INITIAL|FINAL)/attempts)$`,
  'i',
);
const PAYMENT_ATTEMPT_ACTION_ROUTE = new RegExp(
  `^payments/${UUID_PATTERN}/attempts/${UUID_PATTERN}/(?:simulate-approval|simulate-decline)const MAX_REQUEST_BODY_BYTES = 1_048_576;
const UPSTREAM_TIMEOUT_MS = 15_000;
const EXPOSED_API_ROUTES = new Map<string, string>([
  ['auth/csrf', 'GET'],
  ['auth/register', 'POST'],
  ['auth/login', 'POST'],
  ['auth/me', 'GET'],
  ['auth/logout', 'POST'],
  ['auth/sessions/close-others', 'POST'],
  ['admin/security/alerts', 'GET'],
  ['admin/refunds', 'GET'],
  ['admin/occurrence-assignees', 'GET'],
  ['service-requests', 'GET,POST'],
  ['proposals/mine', 'GET'],
  ['contracts/mine', 'GET'],
]);
const UUID_PATTERN =
  '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const PROVIDER_PROFILE_ROUTE = new RegExp(
  '^providers(?:/(?:me(?:/(?:activate|deactivate))?|' + UUID_PATTERN + '))?$',
  'i',
);
const SERVICE_REQUEST_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}(?:/(cancel|proposals))?$`,
  'i',
);
const SERVICE_REQUEST_ATTACHMENT_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}/attachments/${UUID_PATTERN}$`,
  'i',
);
const PROPOSAL_ROUTE = new RegExp(
  `^proposals/${UUID_PATTERN}(?:/(withdraw|reject|accept))?$`,
  'i',
);
const ADMIN_ACCOUNT_ROUTE = new RegExp(
  `^admin/accounts/${UUID_PATTERN}/(block|unblock)$`,
  'i',
);
const CONTRACT_ACTION_ROUTE = new RegExp(
  `^contracts/${UUID_PATTERN}/(?:service-completed|payments/(?:INITIAL|FINAL)/attempts)$`,
  'i',
);
,
  'i',
);
const CONTRACT_CANCELLATION_ROUTE = new RegExp(
  `^contracts/${UUID_PATTERN}/cancellationsconst MAX_REQUEST_BODY_BYTES = 1_048_576;
const UPSTREAM_TIMEOUT_MS = 15_000;
const EXPOSED_API_ROUTES = new Map<string, string>([
  ['auth/csrf', 'GET'],
  ['auth/register', 'POST'],
  ['auth/login', 'POST'],
  ['auth/me', 'GET'],
  ['auth/logout', 'POST'],
  ['auth/sessions/close-others', 'POST'],
  ['admin/security/alerts', 'GET'],
  ['admin/refunds', 'GET'],
  ['admin/occurrence-assignees', 'GET'],
  ['service-requests', 'GET,POST'],
  ['proposals/mine', 'GET'],
  ['contracts/mine', 'GET'],
]);
const UUID_PATTERN =
  '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const PROVIDER_PROFILE_ROUTE = new RegExp(
  '^providers(?:/(?:me(?:/(?:activate|deactivate))?|' + UUID_PATTERN + '))?$',
  'i',
);
const SERVICE_REQUEST_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}(?:/(cancel|proposals))?$`,
  'i',
);
const SERVICE_REQUEST_ATTACHMENT_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}/attachments/${UUID_PATTERN}$`,
  'i',
);
const PROPOSAL_ROUTE = new RegExp(
  `^proposals/${UUID_PATTERN}(?:/(withdraw|reject|accept))?$`,
  'i',
);
const ADMIN_ACCOUNT_ROUTE = new RegExp(
  `^admin/accounts/${UUID_PATTERN}/(block|unblock)$`,
  'i',
);
const CONTRACT_ACTION_ROUTE = new RegExp(
  `^contracts/${UUID_PATTERN}/(?:service-completed|payments/(?:INITIAL|FINAL)/attempts)$`,
  'i',
);
,
  'i',
);
const CANCELLATION_ACTION_ROUTE = new RegExp(
  `^cancellations/${UUID_PATTERN}/(?:respond|withdraw)const MAX_REQUEST_BODY_BYTES = 1_048_576;
const UPSTREAM_TIMEOUT_MS = 15_000;
const EXPOSED_API_ROUTES = new Map<string, string>([
  ['auth/csrf', 'GET'],
  ['auth/register', 'POST'],
  ['auth/login', 'POST'],
  ['auth/me', 'GET'],
  ['auth/logout', 'POST'],
  ['auth/sessions/close-others', 'POST'],
  ['admin/security/alerts', 'GET'],
  ['admin/refunds', 'GET'],
  ['admin/occurrence-assignees', 'GET'],
  ['service-requests', 'GET,POST'],
  ['proposals/mine', 'GET'],
  ['contracts/mine', 'GET'],
]);
const UUID_PATTERN =
  '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const PROVIDER_PROFILE_ROUTE = new RegExp(
  '^providers(?:/(?:me(?:/(?:activate|deactivate))?|' + UUID_PATTERN + '))?$',
  'i',
);
const SERVICE_REQUEST_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}(?:/(cancel|proposals))?$`,
  'i',
);
const SERVICE_REQUEST_ATTACHMENT_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}/attachments/${UUID_PATTERN}$`,
  'i',
);
const PROPOSAL_ROUTE = new RegExp(
  `^proposals/${UUID_PATTERN}(?:/(withdraw|reject|accept))?$`,
  'i',
);
const ADMIN_ACCOUNT_ROUTE = new RegExp(
  `^admin/accounts/${UUID_PATTERN}/(block|unblock)$`,
  'i',
);
const CONTRACT_ACTION_ROUTE = new RegExp(
  `^contracts/${UUID_PATTERN}/(?:service-completed|payments/(?:INITIAL|FINAL)/attempts)$`,
  'i',
);
,
  'i',
);
const ADMIN_REFUND_ACTION_ROUTE = new RegExp(
  `^admin/refunds/${UUID_PATTERN}/(?:simulate-confirmation|simulate-decline)const MAX_REQUEST_BODY_BYTES = 1_048_576;
const UPSTREAM_TIMEOUT_MS = 15_000;
const EXPOSED_API_ROUTES = new Map<string, string>([
  ['auth/csrf', 'GET'],
  ['auth/register', 'POST'],
  ['auth/login', 'POST'],
  ['auth/me', 'GET'],
  ['auth/logout', 'POST'],
  ['auth/sessions/close-others', 'POST'],
  ['admin/security/alerts', 'GET'],
  ['admin/refunds', 'GET'],
  ['admin/occurrence-assignees', 'GET'],
  ['service-requests', 'GET,POST'],
  ['proposals/mine', 'GET'],
  ['contracts/mine', 'GET'],
]);
const UUID_PATTERN =
  '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const PROVIDER_PROFILE_ROUTE = new RegExp(
  '^providers(?:/(?:me(?:/(?:activate|deactivate))?|' + UUID_PATTERN + '))?$',
  'i',
);
const SERVICE_REQUEST_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}(?:/(cancel|proposals))?$`,
  'i',
);
const SERVICE_REQUEST_ATTACHMENT_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}/attachments/${UUID_PATTERN}$`,
  'i',
);
const PROPOSAL_ROUTE = new RegExp(
  `^proposals/${UUID_PATTERN}(?:/(withdraw|reject|accept))?$`,
  'i',
);
const ADMIN_ACCOUNT_ROUTE = new RegExp(
  `^admin/accounts/${UUID_PATTERN}/(block|unblock)$`,
  'i',
);
const CONTRACT_ACTION_ROUTE = new RegExp(
  `^contracts/${UUID_PATTERN}/(?:service-completed|payments/(?:INITIAL|FINAL)/attempts)$`,
  'i',
);
,
  'i',
);
const CONTRACT_OCCURRENCE_ROUTE = new RegExp(
  `^contracts/${UUID_PATTERN}/occurrencesconst MAX_REQUEST_BODY_BYTES = 1_048_576;
const UPSTREAM_TIMEOUT_MS = 15_000;
const EXPOSED_API_ROUTES = new Map<string, string>([
  ['auth/csrf', 'GET'],
  ['auth/register', 'POST'],
  ['auth/login', 'POST'],
  ['auth/me', 'GET'],
  ['auth/logout', 'POST'],
  ['auth/sessions/close-others', 'POST'],
  ['admin/security/alerts', 'GET'],
  ['admin/refunds', 'GET'],
  ['admin/occurrence-assignees', 'GET'],
  ['service-requests', 'GET,POST'],
  ['proposals/mine', 'GET'],
  ['contracts/mine', 'GET'],
]);
const UUID_PATTERN =
  '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const PROVIDER_PROFILE_ROUTE = new RegExp(
  '^providers(?:/(?:me(?:/(?:activate|deactivate))?|' + UUID_PATTERN + '))?$',
  'i',
);
const SERVICE_REQUEST_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}(?:/(cancel|proposals))?$`,
  'i',
);
const SERVICE_REQUEST_ATTACHMENT_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}/attachments/${UUID_PATTERN}$`,
  'i',
);
const PROPOSAL_ROUTE = new RegExp(
  `^proposals/${UUID_PATTERN}(?:/(withdraw|reject|accept))?$`,
  'i',
);
const ADMIN_ACCOUNT_ROUTE = new RegExp(
  `^admin/accounts/${UUID_PATTERN}/(block|unblock)$`,
  'i',
);
const CONTRACT_ACTION_ROUTE = new RegExp(
  `^contracts/${UUID_PATTERN}/(?:service-completed|payments/(?:INITIAL|FINAL)/attempts)$`,
  'i',
);
,
  'i',
);
const OCCURRENCE_ROUTE = new RegExp(
  `^occurrences/(?:mine|${UUID_PATTERN}(?:/(?:messages|review|attachments/${UUID_PATTERN}))?)const MAX_REQUEST_BODY_BYTES = 1_048_576;
const UPSTREAM_TIMEOUT_MS = 15_000;
const EXPOSED_API_ROUTES = new Map<string, string>([
  ['auth/csrf', 'GET'],
  ['auth/register', 'POST'],
  ['auth/login', 'POST'],
  ['auth/me', 'GET'],
  ['auth/logout', 'POST'],
  ['auth/sessions/close-others', 'POST'],
  ['admin/security/alerts', 'GET'],
  ['admin/refunds', 'GET'],
  ['admin/occurrence-assignees', 'GET'],
  ['service-requests', 'GET,POST'],
  ['proposals/mine', 'GET'],
  ['contracts/mine', 'GET'],
]);
const UUID_PATTERN =
  '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const PROVIDER_PROFILE_ROUTE = new RegExp(
  '^providers(?:/(?:me(?:/(?:activate|deactivate))?|' + UUID_PATTERN + '))?$',
  'i',
);
const SERVICE_REQUEST_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}(?:/(cancel|proposals))?$`,
  'i',
);
const SERVICE_REQUEST_ATTACHMENT_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}/attachments/${UUID_PATTERN}$`,
  'i',
);
const PROPOSAL_ROUTE = new RegExp(
  `^proposals/${UUID_PATTERN}(?:/(withdraw|reject|accept))?$`,
  'i',
);
const ADMIN_ACCOUNT_ROUTE = new RegExp(
  `^admin/accounts/${UUID_PATTERN}/(block|unblock)$`,
  'i',
);
const CONTRACT_ACTION_ROUTE = new RegExp(
  `^contracts/${UUID_PATTERN}/(?:service-completed|payments/(?:INITIAL|FINAL)/attempts)$`,
  'i',
);
,
  'i',
);
const ADMIN_OCCURRENCES_ROUTE = new RegExp(
  `^admin/occurrences(?:/${UUID_PATTERN}(?:/(?:assign|decision|review-decision|close|duplicate|conflicts|conflicts/${UUID_PATTERN}/review|messages/${UUID_PATTERN}/moderate))?)?const MAX_REQUEST_BODY_BYTES = 1_048_576;
const UPSTREAM_TIMEOUT_MS = 15_000;
const EXPOSED_API_ROUTES = new Map<string, string>([
  ['auth/csrf', 'GET'],
  ['auth/register', 'POST'],
  ['auth/login', 'POST'],
  ['auth/me', 'GET'],
  ['auth/logout', 'POST'],
  ['auth/sessions/close-others', 'POST'],
  ['admin/security/alerts', 'GET'],
  ['admin/refunds', 'GET'],
  ['admin/occurrence-assignees', 'GET'],
  ['service-requests', 'GET,POST'],
  ['proposals/mine', 'GET'],
  ['contracts/mine', 'GET'],
]);
const UUID_PATTERN =
  '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const PROVIDER_PROFILE_ROUTE = new RegExp(
  '^providers(?:/(?:me(?:/(?:activate|deactivate))?|' + UUID_PATTERN + '))?$',
  'i',
);
const SERVICE_REQUEST_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}(?:/(cancel|proposals))?$`,
  'i',
);
const SERVICE_REQUEST_ATTACHMENT_ROUTE = new RegExp(
  `^service-requests/${UUID_PATTERN}/attachments/${UUID_PATTERN}$`,
  'i',
);
const PROPOSAL_ROUTE = new RegExp(
  `^proposals/${UUID_PATTERN}(?:/(withdraw|reject|accept))?$`,
  'i',
);
const ADMIN_ACCOUNT_ROUTE = new RegExp(
  `^admin/accounts/${UUID_PATTERN}/(block|unblock)$`,
  'i',
);
const CONTRACT_ACTION_ROUTE = new RegExp(
  `^contracts/${UUID_PATTERN}/(?:service-completed|payments/(?:INITIAL|FINAL)/attempts)$`,
  'i',
);
,
  'i',
);
const FORWARDED_REQUEST_HEADERS = [
  'accept',
  'content-type',
  'cookie',
  'origin',
  'x-csrf-token',
] as const;
const FORWARDED_RESPONSE_HEADERS = [
  'cache-control',
  'content-disposition',
  'content-type',
  'etag',
  'last-modified',
  'retry-after',
  'www-authenticate',
  'x-content-type-options',
] as const;

function getAllowedMethods(routePath: string): string | undefined {
  const exposed = EXPOSED_API_ROUTES.get(routePath);
  if (exposed) return exposed;
  if (PROVIDER_PROFILE_ROUTE.test(routePath)) {
    return routePath === 'providers' ||
      (routePath.split('/').length === 2 && !routePath.endsWith('/me'))
      ? 'GET'
      : routePath === 'providers/me'
        ? 'GET,PATCH'
        : 'POST';
  }
  if (SERVICE_REQUEST_ROUTE.test(routePath)) {
    return routePath.endsWith('/cancel')
      ? 'POST'
      : routePath.endsWith('/proposals')
        ? 'GET,POST'
        : 'GET';
  }
  if (SERVICE_REQUEST_ATTACHMENT_ROUTE.test(routePath)) return 'GET';
  if (PROPOSAL_ROUTE.test(routePath)) {
    return /(?:withdraw|reject|accept)$/i.test(routePath) ? 'POST' : 'PATCH';
  }
  if (ADMIN_ACCOUNT_ROUTE.test(routePath)) return 'POST';
  if (
    CONTRACT_ACTION_ROUTE.test(routePath) ||
    PAYMENT_ATTEMPT_ACTION_ROUTE.test(routePath) ||
    CONTRACT_CANCELLATION_ROUTE.test(routePath) ||
    CANCELLATION_ACTION_ROUTE.test(routePath) ||
    ADMIN_REFUND_ACTION_ROUTE.test(routePath)
  ) {
    return 'POST';
  }
  if (CONTRACT_OCCURRENCE_ROUTE.test(routePath)) return 'POST';
  if (OCCURRENCE_ROUTE.test(routePath)) {
    if (routePath === 'occurrences/mine' || /\\/attachments\\//.test(routePath)) {
      return 'GET';
    }
    if (/\\/(?:messages|review)$/.test(routePath)) return 'POST';
    return 'GET';
  }
  if (ADMIN_OCCURRENCES_ROUTE.test(routePath)) {
    return routePath === 'admin/occurrences' ? 'GET' : 'POST';
  }
  return undefined;
}

class RequestBodyTooLargeError extends Error {}

function getInternalApiConfig(): {
  baseUrl: URL;
  secret: string;
  forwardClientIpChain: boolean;
} | null {
  const secret = process.env.API_INTERNAL_SHARED_SECRET;
  const configuredUrl =
    process.env.API_INTERNAL_URL ??
    (process.env.NODE_ENV === 'production'
      ? undefined
      : 'http://127.0.0.1:3001');
  if (!secret || secret.length < 32 || !configuredUrl) return null;

  try {
    const baseUrl = new URL(configuredUrl);
    if (
      !['http:', 'https:'].includes(baseUrl.protocol) ||
      (process.env.NODE_ENV === 'production' &&
        baseUrl.protocol !== 'https:') ||
      baseUrl.username.length > 0 ||
      baseUrl.password.length > 0 ||
      baseUrl.pathname !== '/' ||
      baseUrl.search.length > 0 ||
      baseUrl.hash.length > 0
    ) {
      return null;
    }
    return {
      baseUrl,
      secret,
      forwardClientIpChain: process.env.BFF_TRUSTED_INGRESS === 'true',
    };
  } catch {
    return null;
  }
}

async function readLimitedBody(
  request: Request,
  maxBytes = MAX_REQUEST_BODY_BYTES,
): Promise<Uint8Array> {
  const declaredLength = request.headers.get('content-length');
  if (
    declaredLength &&
    /^\d+$/.test(declaredLength) &&
    Number(declaredLength) > maxBytes
  ) {
    throw new RequestBodyTooLargeError();
  }
  if (!request.body) return new Uint8Array();

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new RequestBodyTooLargeError();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

function jsonError(status: number, message: string): Response {
  return Response.json({ message }, { status });
}

export async function proxyToApi(
  request: Request,
  pathSegments: string[],
): Promise<Response> {
  if (
    pathSegments.length === 0 ||
    pathSegments.some(
      (segment) =>
        segment.length === 0 ||
        segment === '.' ||
        segment === '..' ||
        segment.includes('/') ||
        segment.includes('\\'),
    )
  ) {
    return jsonError(400, 'Invalid API path.');
  }
  const routePath = pathSegments.join('/');
  const allowedMethods = getAllowedMethods(routePath);
  const expectedMethods = allowedMethods?.split(',');
  if (expectedMethods === undefined) {
    return jsonError(404, 'API route not found.');
  }
  if (!expectedMethods.includes(request.method.toUpperCase())) {
    return jsonError(405, 'Method not allowed.');
  }

  const config = getInternalApiConfig();
  if (!config) {
    return jsonError(503, 'Service temporarily unavailable.');
  }

  let body: Uint8Array | undefined;
  if (request.method !== 'GET') {
    try {
      const maxBodyBytes =
        (routePath === 'service-requests' && request.method === 'POST') ||
        (routePath.startsWith('occurrences/') &&
          routePath.endsWith('/messages') &&
          request.method === 'POST')
          ? 16 * 1024 * 1024
          : MAX_REQUEST_BODY_BYTES;
      body = await readLimitedBody(request, maxBodyBytes);
    } catch (error) {
      if (error instanceof RequestBodyTooLargeError) {
        return jsonError(413, 'Request body exceeds the allowed size limit.');
      }
      return jsonError(400, 'Invalid request body.');
    }
  }

  const incomingUrl = new URL(request.url);
  const apiPath = pathSegments
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const upstreamUrl = new URL(
    `/api/v1/${apiPath}${incomingUrl.search}`,
    config.baseUrl,
  );
  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  if (config.forwardClientIpChain) {
    const forwardedFor = request.headers.get('x-forwarded-for');
    if (forwardedFor !== null) headers.set('X-Forwarded-For', forwardedFor);
  }
  headers.set('X-Internal-Api-Key', config.secret);

  const upstreamBody =
    body === undefined ? undefined : new ArrayBuffer(body.byteLength);
  if (body !== undefined && upstreamBody !== undefined) {
    new Uint8Array(upstreamBody).set(body);
  }

  try {
    const upstream = await fetch(upstreamUrl, {
      method: request.method,
      headers,
      ...(upstreamBody === undefined ? {} : { body: upstreamBody }),
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    const responseHeaders = new Headers();
    for (const name of FORWARDED_RESPONSE_HEADERS) {
      const value = upstream.headers.get(name);
      if (value !== null) responseHeaders.set(name, value);
    }
    for (const cookie of upstream.headers.getSetCookie()) {
      responseHeaders.append('Set-Cookie', cookie);
    }
    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === 'TimeoutError' || error.name === 'AbortError')
    ) {
      return jsonError(504, 'The API did not respond within the allowed time.');
    }
    return jsonError(503, 'Service temporarily unavailable.');
  }
}
