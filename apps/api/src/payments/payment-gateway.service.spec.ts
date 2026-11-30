import { afterEach, describe, expect, it, vi } from 'vitest';
import { PaymentGatewayService } from './payment-gateway.service.js';

const token = 'staging-token-for-tests';
function response(status: string, overrides: Record<string, unknown> = {}) {
  return new Response(
    JSON.stringify({
      id: 'payments_demo',
      status,
      environment: 'staging',
      simulated: true,
      created_at: '2026-11-30T12:00:00.000Z',
      amount: 1,
      currency: 'BRL',
      reference: 'test',
      method: 'card',
      ...overrides,
    }),
    { status: 201, headers: { 'Content-Type': 'application/json' } },
  );
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('PaymentGatewayService', () => {
  it('creates a BRL payment with the backend credential and integer-cent conversion', async () => {
    vi.stubEnv('JUNTOS_SE_FAZ_API_TOKEN', token);
    const fetchMock = vi.fn<typeof fetch>(async () =>
      response('pending', {
        amount: 125.5,
        reference: 'contract-payment-attempt-1',
        method: 'pix',
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const result = await new PaymentGatewayService().createPayment({
      amountCents: 12_550,
      reference: 'contract-payment-attempt-1',
      method: 'pix',
    });
    expect(result.status).toBe('pending');
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe(
      'https://www.juntosefaz.com.br/gateway/api/v1/payments',
    );
    expect(new Headers(init?.headers).get('authorization')).toBe(
      `Bearer ${token}`,
    );
    expect(JSON.parse(String(init?.body))).toEqual({
      amount: 125.5,
      currency: 'BRL',
      reference: 'contract-payment-attempt-1',
      method: 'pix',
    });
  });

  it('performs documented Staging payment actions', async () => {
    vi.stubEnv('JUNTOS_SE_FAZ_API_TOKEN', token);
    const fetchMock = vi.fn<typeof fetch>(async () => response('approved'));
    vi.stubGlobal('fetch', fetchMock);
    await new PaymentGatewayService().performAction('payments_demo', 'approve');
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      'https://www.juntosefaz.com.br/gateway/api/v1/payments/payments_demo/approve',
    );
  });

  it('fails closed when the token is missing', async () => {
    vi.stubEnv('JUNTOS_SE_FAZ_API_TOKEN', '');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(
      new PaymentGatewayService().createPayment({
        amountCents: 100,
        reference: 'test',
        method: 'card',
      }),
    ).rejects.toThrow('Payment gateway Staging is not configured');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects responses that are not explicitly simulated Staging responses', async () => {
    vi.stubEnv('JUNTOS_SE_FAZ_API_TOKEN', token);
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async () =>
        response('approved', { simulated: false }),
      ),
    );
    await expect(
      new PaymentGatewayService().createPayment({
        amountCents: 100,
        reference: 'test',
        method: 'card',
      }),
    ).rejects.toThrow('Unexpected payment gateway response');
  });

  it('maps upstream errors and timeouts to a generic service error', async () => {
    vi.stubEnv('JUNTOS_SE_FAZ_API_TOKEN', token);
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async () => new Response(null, { status: 401 })),
    );
    await expect(
      new PaymentGatewayService().createPayment({
        amountCents: 100,
        reference: 'test',
        method: 'card',
      }),
    ).rejects.toThrow('Payment gateway Staging rejected');
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async () => {
        throw new DOMException('timeout', 'TimeoutError');
      }),
    );
    await expect(
      new PaymentGatewayService().createPayment({
        amountCents: 100,
        reference: 'test',
        method: 'card',
      }),
    ).rejects.toThrow('temporarily unavailable');
  });

  it('creates a refund with the backend credential and integer-cent conversion', async () => {
    vi.stubEnv('JUNTOS_SE_FAZ_API_TOKEN', token);
    const fetchMock = vi.fn<typeof fetch>(async () =>
      response('pending', {
        id: 'refunds_demo',
        amount: 75.25,
        reference: 'contract-refund-1',
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const result = await new PaymentGatewayService().createRefund({
      amountCents: 7_525,
      reference: 'contract-refund-1',
    });
    expect(result).toMatchObject({
      id: 'refunds_demo',
      status: 'pending',
      environment: 'staging',
      simulated: true,
    });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe(
      'https://www.juntosefaz.com.br/gateway/api/v1/refunds',
    );
    expect(new Headers(init?.headers).get('authorization')).toBe(
      `Bearer ${token}`,
    );
    expect(JSON.parse(String(init?.body))).toEqual({
      amount: 75.25,
      currency: 'BRL',
      reference: 'contract-refund-1',
    });
  });

  it('performs only the explicit Staging refund action', async () => {
    vi.stubEnv('JUNTOS_SE_FAZ_API_TOKEN', token);
    const fetchMock = vi.fn<typeof fetch>(async () =>
      response('refunded', { id: 'refunds_demo' }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const result = await new PaymentGatewayService().performRefundAction(
      'refunds_demo',
      'refund',
    );
    expect(result.status).toBe('refunded');
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      'https://www.juntosefaz.com.br/gateway/api/v1/refunds/refunds_demo/refund',
    );
  });

  it('rejects refund responses without explicit simulated Staging markers', async () => {
    vi.stubEnv('JUNTOS_SE_FAZ_API_TOKEN', token);
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async () =>
        response('pending', {
          id: 'refunds_demo',
          amount: 10,
          reference: 'refund-test',
          simulated: false,
        }),
      ),
    );
    await expect(
      new PaymentGatewayService().createRefund({
        amountCents: 1_000,
        reference: 'refund-test',
      }),
    ).rejects.toThrow('Unexpected refund gateway response');
  });

});
