import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { proxyToApi } from './api-proxy.js';

const internalSecret = 'internal-api-secret-for-tests-1234567890';

function createFetchMock(response: Response | (() => Response)) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    void input;
    void init;
    return typeof response === 'function' ? response() : response;
  });
}

beforeEach(() => {
  vi.stubEnv('API_INTERNAL_URL', 'http://api.internal:3001');
  vi.stubEnv('API_INTERNAL_SHARED_SECRET', internalSecret);
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_TRUSTED_INGRESS', 'true');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('Next.js API BFF proxy', () => {
  it('forwards approved headers and cookies', async () => {
    const upstream = new Response(JSON.stringify({ success: true }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
    upstream.headers.append(
      'Set-Cookie',
      'juntosefaz_session=opaque; HttpOnly; SameSite=Lax; Path=/',
    );
    upstream.headers.append(
      'Set-Cookie',
      'juntosefaz_csrf=csrf; SameSite=Lax; Path=/',
    );
    const fetchMock = createFetchMock(upstream);
    vi.stubGlobal('fetch', fetchMock);

    const request = new Request(
      'https://web.example.test/api/auth/login?source=form',
      {
        method: 'POST',
        headers: {
          Origin: 'https://web.example.test',
          Cookie: 'juntosefaz_session=opaque; juntosefaz_csrf=csrf',
          'X-CSRF-Token': 'csrf',
          'X-Forwarded-For': '203.0.113.8',
          'Content-Type': 'application/json',
          Authorization: 'Bearer untrusted-browser-token',
          'X-Forwarded-User': 'forged-admin',
        },
        body: JSON.stringify({
          email: 'client@example.test',
          password: 'synthetic-password',
        }),
      },
    );

    const response = await proxyToApi(request, ['auth', 'login']);
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({ success: true });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe(
      'http://api.internal:3001/api/v1/auth/login?source=form',
    );
    const headers = new Headers(init?.headers);
    expect(headers.get('x-internal-api-key')).toBe(internalSecret);
    expect(headers.get('origin')).toBe('https://web.example.test');
    expect(headers.get('cookie')).toContain('juntosefaz_session=opaque');
    expect(headers.get('x-csrf-token')).toBe('csrf');
    expect(headers.get('x-forwarded-for')).toBe('203.0.113.8');
    expect(headers.has('authorization')).toBe(false);
    expect(headers.has('x-forwarded-user')).toBe(false);
    expect(init?.cache).toBe('no-store');
    expect(init?.redirect).toBe('manual');
    expect(init?.signal).toBeInstanceOf(AbortSignal);

    const forwardedCookies = response.headers.getSetCookie();
    expect(forwardedCookies).toHaveLength(2);
    expect(forwardedCookies[0]).toContain('HttpOnly');
    expect(forwardedCookies[1]).toContain('juntosefaz_csrf=csrf');
  });

  it('omits forwarded IP without trusted ingress', async () => {
    const fetchMock = createFetchMock(
      () => new Response(JSON.stringify({ success: true }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('BFF_TRUSTED_INGRESS', 'false');

    const request = new Request('https://web.example.test/api/auth/login', {
      method: 'POST',
      headers: {
        'X-Forwarded-For': '198.51.100.200',
        Origin: 'https://web.example.test',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: 'a@example.test', password: 'secret' }),
    });
    await proxyToApi(request, ['auth', 'login']);
    const [, init] = fetchMock.mock.calls[0]!;
    expect(new Headers(init?.headers).has('x-forwarded-for')).toBe(false);
  });

  it('allows only GET for the admin security alert endpoint', async () => {
    const fetchMock = createFetchMock(
      () =>
        new Response(JSON.stringify({ alerts: [], nextCursor: null }), {
          status: 200,
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const allowed = await proxyToApi(
      new Request(
        'https://web.example.test/api/admin/security/alerts?limit=20',
      ),
      ['admin', 'security', 'alerts'],
    );
    expect(allowed.status).toBe(200);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain(
      '/api/v1/admin/security/alerts?limit=20',
    );

    const rejected = await proxyToApi(
      new Request('https://web.example.test/api/admin/security/alerts', {
        method: 'POST',
      }),
      ['admin', 'security', 'alerts'],
    );
    expect(rejected.status).toBe(405);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
  it('allows POST for admin account actions', async () => {
    const fetchMock = createFetchMock(
      () =>
        new Response(JSON.stringify({ status: 'ADMIN_BLOCKED' }), {
          status: 200,
        }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const userId = '123e4567-e89b-42d3-a456-426614174000';
    const route = `/admin/accounts/${userId}/block`;

    const allowed = await proxyToApi(
      new Request(`https://web.example.test${route}`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Policy violation' }),
      }),
      ['admin', 'accounts', userId, 'block'],
    );
    expect(allowed.status).toBe(200);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain(`/api/v1${route}`);

    const rejected = await proxyToApi(
      new Request(`https://web.example.test${route}`),
      ['admin', 'accounts', userId, 'block'],
    );
    expect(rejected.status).toBe(405);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
  it('allows only the methods required by the request and proposal workflow', async () => {
    const fetchMock = createFetchMock(
      () => new Response(JSON.stringify({ success: true }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const requestId = '123e4567-e89b-42d3-a456-426614174000';
    const proposalId = '123e4567-e89b-42d3-a456-426614174001';

    const createProposal = await proxyToApi(
      new Request(
        `https://web.example.test/api/service-requests/${requestId}/proposals`,
        {
          method: 'POST',
          body: JSON.stringify({ amountCents: 10000 }),
        },
      ),
      ['service-requests', requestId, 'proposals'],
    );
    expect(createProposal.status).toBe(200);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain(
      `/api/v1/service-requests/${requestId}/proposals`,
    );

    const attachment = await proxyToApi(
      new Request(
        `https://web.example.test/api/service-requests/${requestId}/attachments/${proposalId}`,
        { method: 'GET' },
      ),
      ['service-requests', requestId, 'attachments', proposalId],
    );
    expect(attachment.status).toBe(200);

    const acceptProposal = await proxyToApi(
      new Request(
        `https://web.example.test/api/proposals/${proposalId}/accept`,
        {
          method: 'POST',
          body: '{}',
        },
      ),
      ['proposals', proposalId, 'accept'],
    );
    expect(acceptProposal.status).toBe(200);

    const updateProposal = await proxyToApi(
      new Request(`https://web.example.test/api/proposals/${proposalId}`, {
        method: 'PATCH',
        body: JSON.stringify({ amountCents: 12000 }),
      }),
      ['proposals', proposalId],
    );
    expect(updateProposal.status).toBe(200);

    const wrongMethod = await proxyToApi(
      new Request(`https://web.example.test/api/proposals/${proposalId}`, {
        method: 'POST',
      }),
      ['proposals', proposalId],
    );
    expect(wrongMethod.status).toBe(405);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('enforces the 1 MB request body limit before calling the API', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const request = new Request('https://web.example.test/api/auth/register', {
      method: 'POST',
      body: 'x'.repeat(1_048_577),
    });

    const response = await proxyToApi(request, ['auth', 'register']);
    expect(response.status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects invalid path segments and unsupported methods', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const request = new Request('https://web.example.test/api/auth/me');

    await expect((await proxyToApi(request, ['auth', '..'])).status).toBe(400);
    await expect(
      (
        await proxyToApi(
          new Request('https://web.example.test/api/auth/me', {
            method: 'OPTIONS',
          }),
          ['auth', 'me'],
        )
      ).status,
    ).toBe(405);
    const hiddenRoute = await proxyToApi(
      new Request('https://web.example.test/api/internal/debug'),
      ['internal', 'debug'],
    );
    expect(hiddenRoute.status).toBe(404);
    const wrongMethod = await proxyToApi(
      new Request('https://web.example.test/api/auth/login'),
      ['auth', 'login'],
    );
    expect(wrongMethod.status).toBe(405);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fails closed when the internal credential or API URL is invalid', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('API_INTERNAL_SHARED_SECRET', 'short');
    const missingSecret = await proxyToApi(
      new Request('https://web.example.test/api/auth/me'),
      ['auth', 'me'],
    );
    expect(missingSecret.status).toBe(503);

    vi.stubEnv('API_INTERNAL_SHARED_SECRET', internalSecret);
    vi.stubEnv('API_INTERNAL_URL', 'https://user:password@api.internal/path');
    const invalidUrl = await proxyToApi(
      new Request('https://web.example.test/api/auth/me'),
      ['auth', 'me'],
    );
    expect(invalidUrl.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('requires HTTPS for the internal API in production', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ success: true }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('API_INTERNAL_URL', 'http://api.internal:3001');

    const insecure = await proxyToApi(
      new Request('https://web.example.test/api/auth/me'),
      ['auth', 'me'],
    );
    expect(insecure.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();

    vi.stubEnv('API_INTERNAL_URL', 'https://api.internal:3001');
    const secure = await proxyToApi(
      new Request('https://web.example.test/api/auth/me'),
      ['auth', 'me'],
    );
    expect(secure.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('maps upstream timeout to a generic gateway timeout without retry', async () => {
    const fetchMock = vi.fn(async () => {
      throw new DOMException('upstream timeout', 'TimeoutError');
    });
    vi.stubGlobal('fetch', fetchMock);

    const response = await proxyToApi(
      new Request('https://web.example.test/api/auth/me'),
      ['auth', 'me'],
    );
    expect(response.status).toBe(504);
    await expect(response.json()).resolves.toEqual({
      message: 'The API did not respond within the allowed time.',
    });
    expect(fetchMock).toHaveBeenCalledOnce();
  });
  it('exposes only the contract and payment lifecycle routes', async () => {
    const fetchMock = createFetchMock(
      () => new Response(JSON.stringify({ success: true }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const contractId = '123e4567-e89b-42d3-a456-426614174000';
    const paymentId = '123e4567-e89b-42d3-a456-426614174001';
    const attemptId = '123e4567-e89b-42d3-a456-426614174002';

    const list = await proxyToApi(
      new Request('https://web.example.test/api/contracts/mine'),
      ['contracts', 'mine'],
    );
    const complete = await proxyToApi(
      new Request(
        `https://web.example.test/api/contracts/${contractId}/service-completed`,
        { method: 'POST', body: '{}' },
      ),
      ['contracts', contractId, 'service-completed'],
    );
    const createAttempt = await proxyToApi(
      new Request(
        `https://web.example.test/api/contracts/${contractId}/payments/INITIAL/attempts`,
        { method: 'POST', body: JSON.stringify({ method: 'PIX' }) },
      ),
      ['contracts', contractId, 'payments', 'INITIAL', 'attempts'],
    );
    const approve = await proxyToApi(
      new Request(
        `https://web.example.test/api/payments/${paymentId}/attempts/${attemptId}/simulate-approval`,
        { method: 'POST', body: '{}' },
      ),
      ['payments', paymentId, 'attempts', attemptId, 'simulate-approval'],
    );

    expect(list.status).toBe(200);
    expect(complete.status).toBe(200);
    expect(createAttempt.status).toBe(200);
    expect(approve.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(4);

    const unsupported = await proxyToApi(
      new Request(
        `https://web.example.test/api/payments/${paymentId}/attempts/${attemptId}/simulate-approval`,
      ),
      ['payments', paymentId, 'attempts', attemptId, 'simulate-approval'],
    );
    expect(unsupported.status).toBe(405);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('allows only the cancellation and occurrence workflow routes', async () => {
    const fetchMock = createFetchMock(
      () => new Response(JSON.stringify({ success: true }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const contractId = '123e4567-e89b-42d3-a456-426614174000';
    const cancellationId = '123e4567-e89b-42d3-a456-426614174001';
    const occurrenceId = '123e4567-e89b-42d3-a456-426614174002';
    const messageId = '123e4567-e89b-42d3-a456-426614174003';
    const attachmentId = '123e4567-e89b-42d3-a456-426614174004';
    const refundId = '123e4567-e89b-42d3-a456-426614174005';

    const routes: Array<{ path: string[]; method: string }> = [
      { path: ['contracts', contractId, 'cancellations'], method: 'POST' },
      { path: ['cancellations', cancellationId, 'respond'], method: 'POST' },
      { path: ['cancellations', cancellationId, 'withdraw'], method: 'POST' },
      { path: ['contracts', contractId, 'occurrences'], method: 'POST' },
      { path: ['occurrences', 'mine'], method: 'GET' },
      { path: ['occurrences', occurrenceId], method: 'GET' },
      { path: ['occurrences', occurrenceId, 'messages'], method: 'POST' },
      { path: ['occurrences', occurrenceId, 'review'], method: 'POST' },
      {
        path: ['occurrences', occurrenceId, 'attachments', attachmentId],
        method: 'GET',
      },
      { path: ['admin', 'occurrences'], method: 'GET' },
      { path: ['admin', 'occurrence-assignees'], method: 'GET' },
      { path: ['admin', 'refunds'], method: 'GET' },
      {
        path: ['admin', 'refunds', refundId, 'simulate-confirmation'],
        method: 'POST',
      },
      {
        path: ['admin', 'occurrences', occurrenceId, 'decision'],
        method: 'POST',
      },
      {
        path: ['admin', 'occurrences', occurrenceId, 'review-decision'],
        method: 'POST',
      },
      {
        path: ['admin', 'occurrences', occurrenceId, 'close'],
        method: 'POST',
      },
      {
        path: ['admin', 'occurrences', occurrenceId, 'duplicate'],
        method: 'POST',
      },
      {
        path: ['admin', 'occurrences', occurrenceId, 'assign'],
        method: 'POST',
      },
      {
        path: ['admin', 'occurrences', occurrenceId, 'conflicts'],
        method: 'POST',
      },
      {
        path: [
          'admin',
          'occurrences',
          occurrenceId,
          'conflicts',
          messageId,
          'review',
        ],
        method: 'POST',
      },
      {
        path: [
          'admin',
          'occurrences',
          occurrenceId,
          'messages',
          messageId,
          'moderate',
        ],
        method: 'POST',
      },
    ];

    for (const route of routes) {
      const response = await proxyToApi(
        new Request(
          `https://web.example.test/api/${route.path.join('/')}`,
          {
            method: route.method,
            ...(route.method === 'GET' ? {} : { body: '{}' }),
          },
        ),
        route.path,
      );
      expect(response.status, route.path.join('/')).toBe(200);
    }

    const wrongMethod = await proxyToApi(
      new Request(
        `https://web.example.test/api/contracts/${contractId}/cancellations`,
      ),
      ['contracts', contractId, 'cancellations'],
    );
    expect(wrongMethod.status).toBe(405);
    expect(fetchMock).toHaveBeenCalledTimes(routes.length);
  });

  it('allows occurrence evidence uploads larger than the default 1 MB BFF limit', async () => {
    const fetchMock = createFetchMock(
      () => new Response(JSON.stringify({ success: true }), { status: 201 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const occurrenceId = '123e4567-e89b-42d3-a456-426614174002';
    const form = new FormData();
    form.set('body', 'Evidence attached to the occurrence.');
    form.append(
      'attachments',
      new Blob([new Uint8Array(2 * 1024 * 1024)], { type: 'application/pdf' }),
      'evidence.pdf',
    );
    const response = await proxyToApi(
      new Request(
        `https://web.example.test/api/occurrences/${occurrenceId}/messages`,
        { method: 'POST', body: form },
      ),
      ['occurrences', occurrenceId, 'messages'],
    );
    expect(response.status).toBe(201);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

});
