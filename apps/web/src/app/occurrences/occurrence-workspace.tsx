'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import {
  addOccurrenceMessage,
  listMyOccurrences,
  occurrenceAttachmentUrl,
  requestOccurrenceReview,
  type Occurrence,
} from '@/lib/occurrence-client';

function formatDate(value: string | null) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

function resultLabel(result: NonNullable<Occurrence['decisionResult']>) {
  const labels: Record<typeof result, string> = {
    PROCEDENT: 'Procedente',
    PARTIALLY_PROCEDENT: 'Parcialmente procedente',
    UNFOUNDED: 'Improcedente',
    INCONCLUSIVE: 'Inconclusiva',
  };
  return labels[result];
}

function statusLabel(status: Occurrence['status']) {
  const labels: Record<Occurrence['status'], string> = {
    OPEN: 'Aguardando manifestação',
    UNDER_REVIEW: 'Disponível para análise',
    DECIDED: 'Decisão publicada',
    UNDER_REVISION: 'Em revisão',
    CLOSED: 'Encerrada',
  };
  return labels[status];
}

export function OccurrenceWorkspace() {
  const { user, loading: authLoading } = useAuth();
  const [occurrences, setOccurrences] = useState<Occurrence[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Record<string, File[]>>({});
  const [reviewReasons, setReviewReasons] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    setError('');
    try {
      setOccurrences(await listMyOccurrences());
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
    if (user.role !== 'CLIENT' && user.role !== 'PROVIDER') {
      window.location.replace('/');
      return;
    }
    void refresh();
  }, [authLoading, user, refresh]);

  async function sendMessage(occurrenceId: string) {
    const body = drafts[occurrenceId] ?? '';
    if (!body.trim() && (files[occurrenceId]?.length ?? 0) === 0) return;
    setBusyId(occurrenceId);
    setError('');
    setNotice('');
    try {
      await addOccurrenceMessage(
        occurrenceId,
        body,
        files[occurrenceId] ?? [],
      );
      setDrafts((current) => ({ ...current, [occurrenceId]: '' }));
      setFiles((current) => ({ ...current, [occurrenceId]: [] }));
      setNotice('Manifestação registrada no histórico da ocorrência.');
      await refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível enviar a manifestação.',
      );
    } finally {
      setBusyId('');
    }
  }

  async function requestReview(occurrenceId: string) {
    setBusyId(occurrenceId);
    setError('');
    setNotice('');
    try {
      await requestOccurrenceReview(
        occurrenceId,
        reviewReasons[occurrenceId] ?? '',
      );
      setReviewReasons((current) => ({ ...current, [occurrenceId]: '' }));
      setNotice('Solicitação de revisão registrada.');
      await refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível solicitar a revisão.',
      );
    } finally {
      setBusyId('');
    }
  }

  if (authLoading || loading) {
    return (
      <main className="requests-page">
        <p role="status">Carregando ocorrências...</p>
      </main>
    );
  }

  if (!user || (user.role !== 'CLIENT' && user.role !== 'PROVIDER')) {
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
          <h1>Ocorrências</h1>
          <p>Manifestações, respostas e decisões relacionadas às suas contratações.</p>
        </div>
        <Link
          className="auth-button auth-button-secondary auth-button-link"
          href="/contracts"
        >
          Minhas contratações
        </Link>
      </header>

      {error ? <p className="auth-error" role="alert">{error}</p> : null}
      {notice ? <p className="requests-notice" role="status">{notice}</p> : null}

      <section className="requests-panel">
        <h2>Minhas ocorrências ({occurrences.length})</h2>
        {occurrences.length === 0 ? (
          <p className="auth-muted">Você ainda não abriu ou recebeu ocorrências.</p>
        ) : (
          <div className="requests-list">
            {occurrences.map((occurrence) => {
              const canRequestReview =
                occurrence.status === 'DECIDED' &&
                occurrence.reviewRequestedAt === null &&
                occurrence.decisionPublishedAt !== null &&
                Date.now() <=
                  new Date(occurrence.decisionPublishedAt).getTime() +
                    48 * 60 * 60_000;
              return (
                <article className="request-card" key={occurrence.id}>
                  <div className="request-card-heading">
                    <h3>{occurrence.reason}</h3>
                    <span className="request-status">
                      {statusLabel(occurrence.status)}
                    </span>
                  </div>
                  <p>{occurrence.description}</p>
                  <p className="auth-muted">
                    Prazo inicial de manifestação: {formatDate(occurrence.responseDueAt)}
                  </p>
                  {occurrence.decisionResult ? (
                    <div>
                      <h4>Decisão administrativa: {resultLabel(occurrence.decisionResult)}</h4>
                      <p>{occurrence.decisionReason}</p>
                      {occurrence.decisionResult === 'PARTIALLY_PROCEDENT' ? (
                        <p className="auth-muted">
                          A decisão parcial não gera reembolso automático: o critério proporcional ainda depende de definição de negócio.
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                  {occurrence.reviewResult ? (
                    <div>
                      <h4>Resultado da revisão: {resultLabel(occurrence.reviewResult)}</h4>
                      <p>{occurrence.reviewDecisionReason}</p>
                    </div>
                  ) : null}

                  <section className="contracts-payment-stage">
                    <h4>Histórico de mensagens</h4>
                    {occurrence.messages.length === 0 ? (
                      <p className="auth-muted">Nenhuma mensagem registrada.</p>
                    ) : (
                      <ol className="contracts-attempt-list">
                        {occurrence.messages.map((message) => (
                          <li key={message.id}>
                            <p>{message.body}</p>
                            <small>{formatDate(message.createdAt)}</small>
                            {message.attachments.map((attachment) => (
                              <p key={attachment.id}>
                                <a
                                  href={occurrenceAttachmentUrl(
                                    occurrence.id,
                                    attachment.id,
                                  )}
                                >
                                  {attachment.originalName}
                                </a>
                              </p>
                            ))}
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>

                  {occurrence.status !== 'CLOSED' ? (
                    <section className="contracts-payment-stage">
                      <label htmlFor={`message-${occurrence.id}`}>
                        Enviar manifestação
                      </label>
                      <textarea
                        id={`message-${occurrence.id}`}
                        rows={3}
                        maxLength={5000}
                        value={drafts[occurrence.id] ?? ''}
                        onChange={(event) =>
                          setDrafts((current) => ({
                            ...current,
                            [occurrence.id]: event.target.value,
                          }))
                        }
                      />
                      <label htmlFor={`files-${occurrence.id}`}>
                        Anexos (até 3 arquivos, 5 MB cada)
                      </label>
                      <input
                        id={`files-${occurrence.id}`}
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        onChange={(event) =>
                          setFiles((current) => ({
                            ...current,
                            [occurrence.id]: Array.from(
                              event.target.files ?? [],
                            ).slice(0, 3),
                          }))
                        }
                      />
                      <button
                        className="auth-button"
                        disabled={
                          busyId === occurrence.id ||
                          (!(drafts[occurrence.id] ?? '').trim() &&
                            (files[occurrence.id]?.length ?? 0) === 0)
                        }
                        onClick={() => void sendMessage(occurrence.id)}
                        type="button"
                      >
                        Enviar mensagem
                      </button>
                    </section>
                  ) : null}

                  {canRequestReview ? (
                    <section className="contracts-payment-stage">
                      <label htmlFor={`review-${occurrence.id}`}>
                        Justificativa para solicitar revisão (prazo de 48 horas)
                      </label>
                      <textarea
                        id={`review-${occurrence.id}`}
                        rows={3}
                        maxLength={3000}
                        value={reviewReasons[occurrence.id] ?? ''}
                        onChange={(event) =>
                          setReviewReasons((current) => ({
                            ...current,
                            [occurrence.id]: event.target.value,
                          }))
                        }
                      />
                      <button
                        className="auth-button"
                        disabled={
                          busyId === occurrence.id ||
                          !(reviewReasons[occurrence.id] ?? '').trim()
                        }
                        onClick={() => void requestReview(occurrence.id)}
                        type="button"
                      >
                        Solicitar revisão
                      </button>
                    </section>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
