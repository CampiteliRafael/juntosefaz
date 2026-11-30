import { Injectable, ServiceUnavailableException } from '@nestjs/common';

const GATEWAY_BASE_URL = 'https://www.juntosefaz.com.br/gateway/api/v1';
const GATEWAY_TIMEOUT_MS = 15_000;

export type GatewayPaymentMethod = 'pix' | 'card';
export type GatewayPaymentAction = 'approve' | 'decline' | 'cancel';

export interface GatewayPaymentResponse {
  id: string;
  status: 'pending' | 'approved' | 'declined' | 'failed' | 'cancelled';
  environment: 'staging';
  simulated: true;
  createdAt: string;
}

function parseGatewayResponse(value: unknown): GatewayPaymentResponse {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ServiceUnavailableException(
      'Invalid response from payment gateway.',
    );
  }
  const payload = value as Record<string, unknown>;
  const statuses = ['pending', 'approved', 'declined', 'failed', 'cancelled'];
  if (
    typeof payload.id !== 'string' ||
    payload.id.length === 0 ||
    payload.id.length > 160 ||
    typeof payload.status !== 'string' ||
    !statuses.includes(payload.status) ||
    payload.environment !== 'staging' ||
    payload.simulated !== true ||
    typeof payload.created_at !== 'string' ||
    !Number.isFinite(Date.parse(payload.created_at))
  ) {
    throw new ServiceUnavailableException(
      'Unexpected payment gateway response.',
    );
  }
  return {
    id: payload.id,
    status: payload.status as GatewayPaymentResponse['status'],
    environment: 'staging',
    simulated: true,
    createdAt: payload.created_at,
  };
}

@Injectable()
export class PaymentGatewayService {
  async createPayment(input: {
    amountCents: number;
    reference: string;
    method: GatewayPaymentMethod;
  }): Promise<GatewayPaymentResponse> {
    if (!Number.isSafeInteger(input.amountCents) || input.amountCents <= 0) {
      throw new TypeError(
        'Gateway amount must be a positive integer in cents.',
      );
    }
    return this.request('/payments', {
      method: 'POST',
      body: JSON.stringify({
        amount: input.amountCents / 100,
        currency: 'BRL',
        reference: input.reference,
        method: input.method,
      }),
    });
  }

  async performAction(
    paymentId: string,
    action: GatewayPaymentAction,
  ): Promise<GatewayPaymentResponse> {
    if (!paymentId || paymentId.length > 160) {
      throw new TypeError('Gateway payment identifier is invalid.');
    }
    return this.request(
      `/payments/${encodeURIComponent(paymentId)}/${action}`,
      {
        method: 'POST',
        body: JSON.stringify({ reason: 'Juntos e Faz Staging demonstration' }),
      },
    );
  }

  private async request(
    path: string,
    init: { method: 'POST'; body: string },
  ): Promise<GatewayPaymentResponse> {
    const token = process.env.JUNTOS_SE_FAZ_API_TOKEN;
    if (!token || token.trim().length === 0) {
      throw new ServiceUnavailableException(
        'Payment gateway Staging is not configured on the server.',
      );
    }
    let response: Response;
    try {
      response = await fetch(`${GATEWAY_BASE_URL}${path}`, {
        method: init.method,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: init.body,
        cache: 'no-store',
        signal: AbortSignal.timeout(GATEWAY_TIMEOUT_MS),
      });
    } catch {
      throw new ServiceUnavailableException(
        'Payment gateway Staging is temporarily unavailable.',
      );
    }
    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Payment gateway Staging rejected or could not process the request.',
      );
    }
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new ServiceUnavailableException(
        'Payment gateway Staging returned an invalid response.',
      );
    }
    return parseGatewayResponse(payload);
  }
}
