export type OccurrenceResult =
  | 'PROCEDENT'
  | 'PARTIALLY_PROCEDENT'
  | 'UNFOUNDED'
  | 'INCONCLUSIVE';

export type OccurrenceStatus =
  | 'OPEN'
  | 'UNDER_REVIEW'
  | 'DECIDED'
  | 'UNDER_REVISION'
  | 'CLOSED';

export interface OccurrenceAttachment {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface OccurrenceMessage {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;
  hiddenAt: string | null;
  moderationReason: string | null;
  attachments: OccurrenceAttachment[];
}

export interface Occurrence {
  id: string;
  contractId: string;
  contract?: {
    id: string;
    clientId: string;
    providerId: string;
    status: string;
    completedAt: string | null;
  };
  openedById: string;
  counterpartyId: string;
  reason: string;
  description: string;
  status: OccurrenceStatus;
  responseDueAt: string;
  counterpartyRespondedAt: string | null;
  assignedAdminId: string | null;
  assignedAdmin?: { id: string; fullName: string } | null;
  assignments: Array<{
    id: string;
    previousAdminId: string | null;
    newAdminId: string;
    actorId: string;
    reason: string;
    createdAt: string;
  }>;
  conflicts: Array<{
    id: string;
    administratorId: string;
    reason: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    reviewedById: string | null;
    reviewReason: string | null;
    reviewedAt: string | null;
    createdAt: string;
  }>;
  decisionResult: OccurrenceResult | null;
  decisionResponsibleParty: 'CLIENT' | 'PROVIDER' | null;
  decisionReason: string | null;
  decisionPublishedAt: string | null;
  reviewRequestedById: string | null;
  reviewRequestReason: string | null;
  reviewRequestedAt: string | null;
  reviewResult: OccurrenceResult | null;
  reviewResponsibleParty: 'CLIENT' | 'PROVIDER' | null;
  reviewDecisionReason: string | null;
  reviewedAt: string | null;
  closedAt: string | null;
  duplicateOfId: string | null;
  duplicateReason: string | null;
  createdAt: string;
  messages: OccurrenceMessage[];
}

export class OccurrenceApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'OccurrenceApiError';
  }
}

async function readResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as {
    message?: string | string[];
  } | null;
  if (!response.ok) {
    const message = Array.isArray(payload?.message)
      ? payload.message.join(', ')
      : payload?.message;
    throw new OccurrenceApiError(
      message ?? 'Não foi possível concluir a operação.',
      response.status,
    );
  }
  return payload as T;
}

async function csrfToken(): Promise<string> {
  const response = await fetch('/api/auth/csrf', {
    credentials: 'include',
    cache: 'no-store',
  });
  return (await readResponse<{ csrfToken: string }>(response)).csrfToken;
}

async function postJson<T>(path: string, body?: unknown): Promise<T> {
  const token = await csrfToken();
  const response = await fetch(`/api/${path}`, {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': token,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return readResponse<T>(response);
}

export async function listMyOccurrences(): Promise<Occurrence[]> {
  const response = await fetch('/api/occurrences/mine', {
    credentials: 'include',
    cache: 'no-store',
  });
  return readResponse<Occurrence[]>(response);
}

export async function openOccurrence(
  contractId: string,
  input: { reason: string; description: string },
) {
  return postJson<Occurrence>(
    `contracts/${encodeURIComponent(contractId)}/occurrences`,
    input,
  );
}

export async function addOccurrenceMessage(
  occurrenceId: string,
  body: string,
  files: File[] = [],
) {
  const token = await csrfToken();
  const form = new FormData();
  form.set('body', body);
  for (const file of files) form.append('attachments', file);
  const response = await fetch(
    `/api/occurrences/${encodeURIComponent(occurrenceId)}/messages`,
    {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers: { 'X-CSRF-Token': token },
      body: form,
    },
  );
  return readResponse<OccurrenceMessage>(response);
}

export async function requestOccurrenceReview(
  occurrenceId: string,
  reason: string,
) {
  return postJson(
    `occurrences/${encodeURIComponent(occurrenceId)}/review`,
    { reason },
  );
}

export async function listAdminOccurrences(
  status?: OccurrenceStatus,
): Promise<Array<Occurrence & {
  contract: {
    id: string;
    status: string;
    client: { id: string; fullName: string };
    provider: { id: string; fullName: string };
  };
  assignedAdmin: { id: string; fullName: string } | null;
}>> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const response = await fetch(`/api/admin/occurrences${query}`, {
    credentials: 'include',
    cache: 'no-store',
  });
  return readResponse(response);
}

export function decideOccurrence(
  occurrenceId: string,
  result: OccurrenceResult,
  reason: string,
  responsibleParty?: 'CLIENT' | 'PROVIDER',
) {
  return postJson(
    `admin/occurrences/${encodeURIComponent(occurrenceId)}/decision`,
    { result, reason, ...(responsibleParty ? { responsibleParty } : {}) },
  );
}

export function decideOccurrenceReview(
  occurrenceId: string,
  result: OccurrenceResult,
  reason: string,
  responsibleParty?: 'CLIENT' | 'PROVIDER',
) {
  return postJson(
    `admin/occurrences/${encodeURIComponent(occurrenceId)}/review-decision`,
    { result, reason, ...(responsibleParty ? { responsibleParty } : {}) },
  );
}

export function closeOccurrence(occurrenceId: string) {
  return postJson(
    `admin/occurrences/${encodeURIComponent(occurrenceId)}/close`,
  );
}

export function moderateOccurrenceMessage(
  occurrenceId: string,
  messageId: string,
  reason: string,
) {
  return postJson(
    `admin/occurrences/${encodeURIComponent(occurrenceId)}/messages/${encodeURIComponent(messageId)}/moderate`,
    { reason },
  );
}

export function occurrenceAttachmentUrl(
  occurrenceId: string,
  attachmentId: string,
) {
  return `/api/occurrences/${encodeURIComponent(occurrenceId)}/attachments/${encodeURIComponent(attachmentId)}`;
}

export async function getOccurrence(
  occurrenceId: string,
): Promise<Occurrence> {
  const response = await fetch(
    `/api/occurrences/${encodeURIComponent(occurrenceId)}`,
    { credentials: 'include', cache: 'no-store' },
  );
  return readResponse<Occurrence>(response);
}

export interface OccurrenceAssignee {
  id: string;
  fullName: string;
  role: 'ADMIN' | 'SUPER_ADMIN';
}

export async function listOccurrenceAssignees(): Promise<OccurrenceAssignee[]> {
  const response = await fetch('/api/admin/occurrence-assignees', {
    credentials: 'include',
    cache: 'no-store',
  });
  return readResponse<OccurrenceAssignee[]>(response);
}

export function assignOccurrence(
  occurrenceId: string,
  newAdminId: string,
  reason: string,
) {
  return postJson(
    `admin/occurrences/${encodeURIComponent(occurrenceId)}/assign`,
    { newAdminId, reason },
  );
}

export function declareOccurrenceConflict(
  occurrenceId: string,
  reason: string,
) {
  return postJson(
    `admin/occurrences/${encodeURIComponent(occurrenceId)}/conflicts`,
    { reason },
  );
}

export function reviewOccurrenceConflict(
  occurrenceId: string,
  conflictId: string,
  decision: 'APPROVE' | 'REJECT',
  reason: string,
  newAdminId?: string,
) {
  return postJson(
    `admin/occurrences/${encodeURIComponent(occurrenceId)}/conflicts/${encodeURIComponent(conflictId)}/review`,
    { decision, reason, ...(newAdminId ? { newAdminId } : {}) },
  );
}

export function markOccurrenceDuplicate(
  occurrenceId: string,
  duplicateOfId: string,
  reason: string,
) {
  return postJson(
    `admin/occurrences/${encodeURIComponent(occurrenceId)}/duplicate`,
    { duplicateOfId, reason },
  );
}
