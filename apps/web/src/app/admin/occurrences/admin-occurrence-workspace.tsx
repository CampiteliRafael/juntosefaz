'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import {
  closeOccurrence,
  decideOccurrence,
  decideOccurrenceReview,
  getOccurrence,
  listAdminOccurrences,
  moderateOccurrenceMessage,
  type Occurrence,
  type OccurrenceResult,
} from '@/lib/occurrence-client';

type AdminOccurrenceSummary = Awaited<
  ReturnType<typeof listAdminOccurrences>
>[number];

const RESULTS: Array<{ value: OccurrenceResult; label: string }> = [
  { value: 'PROCEDENT', label: 'Procedente' },
  { value: 'PARTIALLY_PROCEDENT', label: 'Parcialmente procedente' },
  { value: 'UNFOUNDED', label: 'Improcedente' },
  { value: 'INCONCLUSIVE', label: 'Inconclusiva' },
];

function formatDate(value: string | null) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function AdminOccurrenceWorkspace() {
  const { user, loading: authLoading } = useAuth();
  const [occurrences, setOccurrences] = useState<AdminOccurrenceSummary[]>([]);
  const [selected, setSelected] = useState<Occurrence | null>(null);
  const [result, setResult] = useState<OccurrenceResult>('INCONCLUSIVE');
  const [responsibleParty, setResponsibleParty] = useState<
    'CLIENT' | 'PROVIDER' | ''
  >('');
  const [reason, setReason] = useState('');
  const [moderationReasons, setModerationReasons] = useState<
    Record<string, string>
  >({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    setError('');
    try {
      setOccurrences(await listAdminOccurrences());
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível carregar as ocorrências.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      window.location.replace('/login');
      return;
    }
    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      window.location.replace('/');
      return;
    }
    void refresh();
  }, [authLoading, user, refresh]);

  async function selectOccurrence(occurrenceId: string) {
    setBusy(true);
    setError('');
    try {
      setSelected(await getOccurrence(occurrenceId));
      setReason('');
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível abrir a ocorrência.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitDecision(isReview: boolean) {
    if (!selected) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (isReview) {
        await decideOccurrenceReview(
          selected.id,
          result,
          reason,
          responsibleParty || undefined,
        );
      } else {
        await decideOccurrence(
          selected.id,
          result,
          reason,
          responsibleParty || undefined,
        );
      }
      setNotice(isReview ? 'Revisão registrada e ocorrência encerrada.' : 'Decisão publicada.');
      setSelected(await getOccurrence(selected.id));
      await refresh();
      setReason('');
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível registrar a decisão.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function closeAfterWindow() {
    if (!selected) return;
    setBusy(true);
    setError('');
    try {
      await closeOccurrence(selected.id);
      setSelected(await getOccurrence(selected.id));
      setNotice('Ocorrência encerrada após o prazo de revisão.');
      await refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível encerrar a ocorrência.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function moderate(messageId: string) {
    if (!selected) return;
    setBusy(true);
    setError('');
    try {
      await moderateOccurrenceMessage(
        selected.id,
        messageId,
        moderationReasons[messageId] ?? '',
      );
      setSelected(await getOccurrence(selected.id));
      setNotice('Visualização da mensagem restringida. O conteúdo original foi preservado.');
      setModerationReasons((current) => ({ ...current, [messageId]: '' }));
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível moderar a mensagem.',
      );
    } finally {
      setBusy(false);
    }
  }

  if (authLoading || loading) {
    return (
      <main className="requests-page">
        <p role="status">Carregando painel de ocorrências...</p>
      </main>
    );
  }

  if (!user || (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN')) {
    return (
      <main className="requests-page">
        <p role="status">Redirecionando...</p>
      </main>
    );
  }

  return (
    <main className="requests-page">
      <header className="requests-header">
        <div>
          <Link className="auth-brand" href="/">
            Juntos e Faz
          </Link>
          <h1>Gestão de ocorrências</h1>
          <p>Análise humana, decisões fundamentadas e histórico auditável.</p>
        </div>
        <Link
          className="auth-button auth-button-secondary auth-button-link"
          href="/"
        >
          Voltar
        </Link>
      </header>

      {error ? <p className="auth-error" role="alert">{error}</p> : null}
      {notice ? <p className="requests-notice" role="status">{notice}</p> : null}

      <section className="requests-panel">
        <h2>Fila de ocorrências ({occurrences.length})</h2>
        <div className="requests-list">
          {occurrences.map((occurrence) => (
            <article className="request-card" key={occurrence.id}>
              <div className="request-card-heading">
                <h3>{occurrence.reason}</h3>
                <span className="request-status">{occurrence.status}</span>
              </div>
              <p>{occurrence.description}</p>
              <p className="auth-muted">
                Cliente: {occurrence.contract.client.fullName} · Prestador:{' '}
                {occurrence.contract.provider.fullName}
              </p>
              <button
                className="auth-button auth-button-secondary"
                disabled={busy}
                onClick={() => void selectOccurrence(occurrence.id)}
                type="button"
              >
                Analisar ocorrência
              </button>
            </article>
          ))}
        </div>
      </section>

      {selected ? (
        <section className="requests-panel">
          <h2>Detalhes da ocorrência</h2>
          <p>{selected.description}</p>
          <p className="auth-muted">
            Prazo de resposta: {formatDate(selected.responseDueAt)}
          </p>
          {selected.messages.map((message) => (
            <article className="request-card" key={message.id}>
              <p>{message.body}</p>
              <small>{formatDate(message.createdAt)}</small>
              {message.attachments.map((attachment) => (
                <p key={attachment.id}>
                  <a
                    href={`/api/occurrences/${selected.id}/attachments/${attachment.id}`}
                  >
                    {attachment.originalName}
                  </a>
                </p>
              ))}
              <label htmlFor={`moderation-${message.id}`}>
                Justificativa para restringir visualização
              </label>
              <input
                id={`moderation-${message.id}`}
                maxLength={1000}
                value={moderationReasons[message.id] ?? ''}
                onChange={(event) =>
                  setModerationReasons((current) => ({
                    ...current,
                    [message.id]: event.target.value,
                  }))
                }
              />
              <button
                className="auth-button auth-button-secondary"
                disabled={busy || !(moderationReasons[message.id] ?? '').trim()}
                onClick={() => void moderate(message.id)}
                type="button"
              >
                Restringir visualização
              </button>
            </article>
          ))}

          {selected.status === 'OPEN' || selected.status === 'UNDER_REVIEW' ? (
            <div className="contracts-payment-stage">
              <h3>Registrar decisão</h3>
              <label htmlFor="occurrence-result">Resultado</label>
              <select
                id="occurrence-result"
                value={result}
                onChange={(event) => {
                  const next = event.target.value as OccurrenceResult;
                  setResult(next);
                  if (next !== 'PROCEDENT' && next !== 'PARTIALLY_PROCEDENT') {
                    setResponsibleParty('');
                  }
                }}
              >
                {RESULTS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {result === 'PROCEDENT' ||
              result === 'PARTIALLY_PROCEDENT' ? (
                <>
                  <label htmlFor="occurrence-responsible-party">
                    Parte responsável
                  </label>
                  <select
                    id="occurrence-responsible-party"
                    value={responsibleParty}
                    onChange={(event) =>
                      setResponsibleParty(
                        event.target.value as 'CLIENT' | 'PROVIDER' | '',
                      )
                    }
                  >
                    <option value="">Selecione a parte responsável</option>
                    <option value="CLIENT">Cliente</option>
                    <option value="PROVIDER">Prestador</option>
                  </select>
                </>
              ) : null}
              <label htmlFor="occurrence-decision-reason">Fundamentação</label>
              <textarea
                id="occurrence-decision-reason"
                rows={4}
                maxLength={5000}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
              <button
                className="auth-button"
                disabled={
                  busy ||
                  !reason.trim() ||
                  ((result === 'PROCEDENT' ||
                    result === 'PARTIALLY_PROCEDENT') &&
                    !responsibleParty)
                }
                onClick={() => void submitDecision(false)}
                type="button"
              >
                Publicar decisão
              </button>
            </div>
          ) : null}

          {selected.status === 'UNDER_REVISION' ? (
            <div className="contracts-payment-stage">
              <h3>Decidir revisão</h3>
              <p>Motivo apresentado: {selected.reviewRequestReason}</p>
              <label htmlFor="occurrence-review-result">Resultado da revisão</label>
              <select
                id="occurrence-review-result"
                value={result}
                onChange={(event) => {
                  const next = event.target.value as OccurrenceResult;
                  setResult(next);
                  if (next !== 'PROCEDENT' && next !== 'PARTIALLY_PROCEDENT') {
                    setResponsibleParty('');
                  }
                }}
              >
                {RESULTS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {result === 'PROCEDENT' ||
              result === 'PARTIALLY_PROCEDENT' ? (
                <>
                  <label htmlFor="occurrence-review-responsible-party">
                    Parte responsável
                  </label>
                  <select
                    id="occurrence-review-responsible-party"
                    value={responsibleParty}
                    onChange={(event) =>
                      setResponsibleParty(
                        event.target.value as 'CLIENT' | 'PROVIDER' | '',
                      )
                    }
                  >
                    <option value="">Selecione a parte responsável</option>
                    <option value="CLIENT">Cliente</option>
                    <option value="PROVIDER">Prestador</option>
                  </select>
                </>
              ) : null}
              <label htmlFor="occurrence-review-reason">Fundamentação</label>
              <textarea
                id="occurrence-review-reason"
                rows={4}
                maxLength={5000}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
              <button
                className="auth-button"
                disabled={
                  busy ||
                  !reason.trim() ||
                  ((result === 'PROCEDENT' ||
                    result === 'PARTIALLY_PROCEDENT') &&
                    !responsibleParty)
                }
                onClick={() => void submitDecision(true)}
                type="button"
              >
                Registrar decisão da revisão
              </button>
            </div>
          ) : null}

          {selected.status === 'DECIDED' &&
          selected.reviewRequestedAt === null &&
          selected.decisionPublishedAt !== null &&
          Date.now() >=
            new Date(selected.decisionPublishedAt).getTime() +
              48 * 60 * 60_000 ? (
            <button
              className="auth-button"
              disabled={busy}
              onClick={() => void closeAfterWindow()}
              type="button"
            >
              Encerrar após prazo de revisão
            </button>
          ) : null}
        </section>
      ) : null}
    </main>
  );
}
