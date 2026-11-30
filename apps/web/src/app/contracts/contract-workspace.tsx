'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import {
  completeContractService,
  createPaymentAttempt,
  listMyContracts,
  simulatePaymentAction,
  type Contract,
  type ContractPayment,
  type ContractStatus,
  type PaymentStage,
  requestContractCancellation,
  respondToContractCancellation,
  withdrawContractCancellation,
} from '@/lib/contract-client';
import { openOccurrence } from '@/lib/occurrence-client';

function formatMoney(amountCents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(amountCents / 100);
}

function formatDate(value: string | null): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

function contractStatusLabel(status: ContractStatus): string {
  const labels: Record<ContractStatus, string> = {
    AWAITING_INITIAL_PAYMENT: 'Aguardando pagamento do sinal',
    IN_PROGRESS: 'Em execução',
    COMPLETED: 'Concluído',
    AWAITING_FINAL_PAYMENT: 'Aguardando pagamento do saldo',
    PAID: 'Quitado',
    CANCELLED: 'Cancelado',
  };
  return labels[status];
}

function paymentStatusLabel(status: ContractPayment['status']): string {
  const labels: Record<ContractPayment['status'], string> = {
    PENDING: 'Pendente',
    PROCESSING: 'Processando',
    PAID: 'Aprovado (simulado)',
    FAILED: 'Recusado/falhou',
    CANCELLED: 'Cancelado',
    EXPIRED: 'Expirado',
  };
  return labels[status];
}

function getPayment(contract: Contract, stage: PaymentStage) {
  return contract.payments.find((payment) => payment.stage === stage);
}

export function ContractWorkspace() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancellationReasons, setCancellationReasons] = useState<
    Record<string, string>
  >({});
  const [agreedRefundAmounts, setAgreedRefundAmounts] = useState<
    Record<string, string>
  >({});
  const [occurrenceReasons, setOccurrenceReasons] = useState<
    Record<string, string>
  >({});
  const [occurrenceDescriptions, setOccurrenceDescriptions] = useState<
    Record<string, string>
  >({});

  const refresh = useCallback(async () => {
    if (!user || (user.role !== 'CLIENT' && user.role !== 'PROVIDER')) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      setContracts(await listMyContracts());
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível carregar suas contratações.',
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.role !== 'CLIENT' && user.role !== 'PROVIDER') {
      router.replace('/');
      return;
    }
    void refresh();
  }, [authLoading, user, router, refresh]);

  async function runAction(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(success);
      await refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível concluir a operação.',
      );
    } finally {
      setBusy(false);
    }
  }

  if (authLoading) {
    return (
      <main className="requests-page">
        <p role="status">Verificando sua sessão...</p>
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

  if (loading) {
    return (
      <main className="requests-page">
        <p role="status">Carregando suas contratações...</p>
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
          <h1>Minhas contratações</h1>
          <p>Acompanhe a execução e as etapas de pagamento dos serviços.</p>
        </div>
        <Link
          className="auth-button auth-button-secondary auth-button-link"
          href={user.role === 'CLIENT' ? '/requests' : '/proposals'}
        >
          {user.role === 'CLIENT' ? 'Minhas solicitações' : 'Minhas propostas'}
        </Link>
        <Link
          className="auth-button auth-button-secondary auth-button-link"
          href="/occurrences"
        >
          Ocorrências
        </Link>
      </header>

      <p className="contracts-simulation-note">
        Gateway Juntos Se Faz Staging: as aprovações exibidas nesta demonstração
        são simuladas e não representam recebimento ou movimentação financeira
        real.
      </p>
      {error ? (
        <p className="auth-error" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="requests-notice" role="status">
          {notice}
        </p>
      ) : null}

      <section className="requests-panel">
        <h2>Contratações ({contracts.length})</h2>
        {contracts.length === 0 ? (
          <p className="auth-muted">Você ainda não possui contratações.</p>
        ) : (
          <div className="requests-list">
            {contracts.map((contract) => {
              const initialPayment = getPayment(contract, 'INITIAL');
              const finalPayment = getPayment(contract, 'FINAL');
              return (
                <article
                  className="request-card contract-card"
                  key={contract.id}
                >
                  <div className="request-card-heading">
                    <h3>{contract.serviceRequest.title}</h3>
                    <span className="request-status">
                      {contractStatusLabel(contract.status)}
                    </span>
                  </div>
                  <p>{contract.proposal.description}</p>
                  <dl>
                    <div>
                      <dt>Valor contratado</dt>
                      <dd>{formatMoney(contract.totalAmountCents)}</dd>
                    </div>
                    <div>
                      <dt>Aceita em</dt>
                      <dd>{formatDate(contract.acceptedAt)}</dd>
                    </div>
                    <div>
                      <dt>Prazo inicial</dt>
                      <dd>{formatDate(contract.initialPaymentDueAt)}</dd>
                    </div>
                    {contract.completedAt ? (
                      <div>
                        <dt>Serviço concluído</dt>
                        <dd>{formatDate(contract.completedAt)}</dd>
                      </div>
                    ) : null}
                  </dl>

                  {initialPayment ? (
                    <PaymentStageCard
                      contract={contract}
                      payment={initialPayment}
                      stage="INITIAL"
                      busy={busy}
                      role={user.role}
                      onCreate={(method) =>
                        void runAction(
                          () =>
                            createPaymentAttempt(
                              contract.id,
                              'INITIAL',
                              method,
                            ),
                          'Tentativa do sinal registrada no gateway Staging.',
                        )
                      }
                      onSimulate={(paymentId, attemptId, action) =>
                        void runAction(
                          () =>
                            simulatePaymentAction(paymentId, attemptId, action),
                          action === 'approval'
                            ? 'Aprovação simulada do sinal registrada.'
                            : 'Recusa simulada registrada. Você pode iniciar uma nova tentativa.',
                        )
                      }
                    />
                  ) : null}

                  {finalPayment ? (
                    <PaymentStageCard
                      contract={contract}
                      payment={finalPayment}
                      stage="FINAL"
                      busy={busy}
                      role={user.role}
                      onCreate={(method) =>
                        void runAction(
                          () =>
                            createPaymentAttempt(contract.id, 'FINAL', method),
                          'Tentativa do saldo registrada no gateway Staging.',
                        )
                      }
                      onSimulate={(paymentId, attemptId, action) =>
                        void runAction(
                          () =>
                            simulatePaymentAction(paymentId, attemptId, action),
                          action === 'approval'
                            ? 'Aprovação simulada do saldo registrada.'
                            : 'Recusa simulada registrada. Você pode iniciar uma nova tentativa.',
                        )
                      }
                    />
                  ) : null}

                  {user.role === 'PROVIDER' &&
                  contract.status === 'IN_PROGRESS' ? (
                    <button
                      className="auth-button"
                      disabled={busy}
                      onClick={() =>
                        void runAction(
                          () => completeContractService(contract.id),
                          'Conclusão registrada. O saldo foi disponibilizado ao cliente.',
                        )
                      }
                      type="button"
                    >
                      Marcar serviço como concluído
                    </button>
                  ) : null}

                  {[
                    'AWAITING_INITIAL_PAYMENT',
                    'IN_PROGRESS',
                    'AWAITING_FINAL_PAYMENT',
                  ].includes(contract.status) ? (
                    <section className="contracts-payment-stage">
                      <h4>Cancelamento da contratação</h4>
                      <label htmlFor={`cancellation-reason-${contract.id}`}>
                        Motivo
                      </label>
                      <textarea
                        id={`cancellation-reason-${contract.id}`}
                        rows={3}
                        maxLength={1000}
                        value={cancellationReasons[contract.id] ?? ''}
                        onChange={(event) =>
                          setCancellationReasons((current) => ({
                            ...current,
                            [contract.id]: event.target.value,
                          }))
                        }
                      />
                      {user.role === 'CLIENT' ? (
                        <button
                          className="auth-button auth-button-secondary"
                          disabled={busy || !(cancellationReasons[contract.id] ?? '').trim()}
                          onClick={() =>
                            void runAction(
                              () =>
                                requestContractCancellation(contract.id, {
                                  type: 'CLIENT_WITHDRAWAL',
                                  reason: cancellationReasons[contract.id] ?? '',
                                }),
                              'Cancelamento do cliente registrado conforme a política da plataforma.',
                            )
                          }
                          type="button"
                        >
                          Desistir da contratação
                        </button>
                      ) : (
                        <button
                          className="auth-button auth-button-secondary"
                          disabled={busy || !(cancellationReasons[contract.id] ?? '').trim()}
                          onClick={() =>
                            void runAction(
                              () =>
                                requestContractCancellation(contract.id, {
                                  type: 'PROVIDER_WITHDRAWAL',
                                  reason: cancellationReasons[contract.id] ?? '',
                                }),
                              'Cancelamento do prestador registrado. O reembolso simulado foi encaminhado ao Staging quando havia valores pagos.',
                            )
                          }
                          type="button"
                        >
                          Desistir da contratação
                        </button>
                      )}
                      <label htmlFor={`cancellation-refund-${contract.id}`}>
                        Valor de reembolso proposto no acordo (centavos)
                      </label>
                      <input
                        id={`cancellation-refund-${contract.id}`}
                        inputMode="numeric"
                        type="number"
                        min={0}
                        max={contract.payments
                          .filter((payment) => payment.status === 'PAID')
                          .reduce((total, payment) => total + payment.amountCents, 0)}
                        value={agreedRefundAmounts[contract.id] ?? ''}
                        onChange={(event) =>
                          setAgreedRefundAmounts((current) => ({
                            ...current,
                            [contract.id]: event.target.value,
                          }))
                        }
                      />
                      <button
                        className="auth-button auth-button-secondary"
                        disabled={
                          busy ||
                          !(cancellationReasons[contract.id] ?? '').trim() ||
                          agreedRefundAmounts[contract.id] === undefined ||
                          agreedRefundAmounts[contract.id] === '' ||
                          !Number.isSafeInteger(Number(agreedRefundAmounts[contract.id]))
                        }
                        onClick={() =>
                          void runAction(
                            () =>
                              requestContractCancellation(contract.id, {
                                type: 'MUTUAL_AGREEMENT',
                                reason: cancellationReasons[contract.id] ?? '',
                                agreedRefundAmountCents: Number(
                                  agreedRefundAmounts[contract.id],
                                ),
                              }),
                            'Proposta de encerramento consensual enviada para confirmação da outra parte.',
                          )
                        }
                        type="button"
                      >
                        Propor encerramento consensual
                      </button>
                    </section>
                  ) : null}

                  {[
                    'AWAITING_INITIAL_PAYMENT',
                    'IN_PROGRESS',
                    'AWAITING_FINAL_PAYMENT',
                  ].includes(contract.status) ||
                  (contract.status === 'PAID' &&
                    contract.completedAt !== null &&
                    Date.now() <=
                      new Date(contract.completedAt).getTime() +
                        7 * 24 * 60 * 60_000) ? (
                    <section className="contracts-payment-stage">
                      <h4>Abrir ocorrência</h4>
                      <label htmlFor={`occurrence-reason-${contract.id}`}>
                        Motivo
                      </label>
                      <input
                        id={`occurrence-reason-${contract.id}`}
                        maxLength={160}
                        value={occurrenceReasons[contract.id] ?? ''}
                        onChange={(event) =>
                          setOccurrenceReasons((current) => ({
                            ...current,
                            [contract.id]: event.target.value,
                          }))
                        }
                      />
                      <label htmlFor={`occurrence-description-${contract.id}`}>
                        Descrição
                      </label>
                      <textarea
                        id={`occurrence-description-${contract.id}`}
                        rows={3}
                        maxLength={5000}
                        value={occurrenceDescriptions[contract.id] ?? ''}
                        onChange={(event) =>
                          setOccurrenceDescriptions((current) => ({
                            ...current,
                            [contract.id]: event.target.value,
                          }))
                        }
                      />
                      <button
                        className="auth-button auth-button-secondary"
                        disabled={
                          busy ||
                          !(occurrenceReasons[contract.id] ?? '').trim() ||
                          !(occurrenceDescriptions[contract.id] ?? '').trim()
                        }
                        onClick={() =>
                          void runAction(
                            () =>
                              openOccurrence(contract.id, {
                                reason: occurrenceReasons[contract.id] ?? '',
                                description:
                                  occurrenceDescriptions[contract.id] ?? '',
                              }),
                            'Ocorrência aberta. A outra parte tem 48 horas para apresentar sua manifestação.',
                          )
                        }
                        type="button"
                      >
                        Registrar ocorrência
                      </button>
                    </section>
                  ) : null}

                  {contract.cancellations.length > 0 ? (
                    <section className="contracts-payment-stage">
                      <h4>Histórico de cancelamentos</h4>
                      {contract.cancellations.map((cancellation) => (
                        <article key={cancellation.id}>
                          <p>
                            {cancellation.type === 'MUTUAL_AGREEMENT'
                              ? 'Acordo consensual'
                              : cancellation.type === 'CLIENT_WITHDRAWAL'
                                ? 'Desistência do cliente'
                                : 'Desistência do prestador'}{' '}
                            · {cancellation.status}
                          </p>
                          <p>{cancellation.reason}</p>
                          {cancellation.status === 'PENDING' &&
                          cancellation.counterpartyId === user.id ? (
                            <div className="contracts-actions">
                              <button
                                className="auth-button"
                                disabled={busy}
                                onClick={() =>
                                  void runAction(
                                    () =>
                                      respondToContractCancellation(
                                        cancellation.id,
                                        'CONFIRM',
                                      ),
                                    'Acordo confirmado e contratação cancelada.',
                                  )
                                }
                                type="button"
                              >
                                Confirmar acordo
                              </button>
                              <button
                                className="auth-button auth-button-secondary"
                                disabled={busy}
                                onClick={() =>
                                  void runAction(
                                    () =>
                                      respondToContractCancellation(
                                        cancellation.id,
                                        'REJECT',
                                      ),
                                    'Proposta de encerramento recusada.',
                                  )
                                }
                                type="button"
                              >
                                Recusar acordo
                              </button>
                            </div>
                          ) : null}
                          {cancellation.status === 'PENDING' &&
                          cancellation.requestedById === user.id ? (
                            <button
                              className="auth-button auth-button-secondary"
                              disabled={busy}
                              onClick={() =>
                                void runAction(
                                  () =>
                                    withdrawContractCancellation(
                                      cancellation.id,
                                    ),
                                  'Proposta de encerramento retirada.',
                                )
                              }
                              type="button"
                            >
                              Retirar proposta
                            </button>
                          ) : null}
                        </article>
                      ))}
                    </section>
                  ) : null}

                  {contract.refunds.length > 0 ? (
                    <section className="contracts-payment-stage">
                      <h4>Histórico de reembolsos</h4>
                      {contract.refunds.map((refund) => (
                        <p key={refund.id}>
                          {formatMoney(refund.amountCents)} · {refund.status}
                          {refund.simulated
                            ? ' · Staging simulado; não representa devolução financeira real.'
                            : ''}
                        </p>
                      ))}
                    </section>
                  ) : null}

                  {user.role === 'CLIENT' &&
                  contract.status === 'AWAITING_FINAL_PAYMENT' &&
                  contract.finalPaymentReminderAt ? (
                    <p className="contracts-overdue-note" role="status">
                      O prazo de 24 horas para o pagamento do saldo terminou. O
                      pagamento continua pendente e a contratação não é
                      cancelada automaticamente.
                    </p>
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

function PaymentStageCard({
  contract,
  payment,
  stage,
  busy,
  role,
  onCreate,
  onSimulate,
}: {
  contract: Contract;
  payment: ContractPayment;
  stage: PaymentStage;
  busy: boolean;
  role: string;
  onCreate: (method: 'PIX' | 'CARD') => void;
  onSimulate: (
    paymentId: string,
    attemptId: string,
    action: 'approval' | 'decline',
  ) => void;
}) {
  const title = stage === 'INITIAL' ? 'Sinal (50%)' : 'Saldo (50%)';
  const latestAttempt = payment.attempts[0];
  const activeAttempt =
    latestAttempt?.status === 'PENDING' ||
    latestAttempt?.status === 'PROCESSING';
  const expectedContractStatus =
    stage === 'INITIAL' ? 'AWAITING_INITIAL_PAYMENT' : 'AWAITING_FINAL_PAYMENT';
  const canStart =
    role === 'CLIENT' &&
    contract.status === expectedContractStatus &&
    payment.status !== 'PAID' &&
    !activeAttempt &&
    (stage === 'FINAL' || new Date(payment.dueAt).getTime() > Date.now());

  return (
    <section className="contracts-payment-stage">
      <div className="request-card-heading">
        <h4>{title}</h4>
        <span className="request-status">
          {paymentStatusLabel(payment.status)}
        </span>
      </div>
      <dl>
        <div>
          <dt>Valor</dt>
          <dd>{formatMoney(payment.amountCents)}</dd>
        </div>
        <div>
          <dt>Vencimento</dt>
          <dd>{formatDate(payment.dueAt)}</dd>
        </div>
        <div>
          <dt>Quitado em</dt>
          <dd>{formatDate(payment.paidAt)}</dd>
        </div>
      </dl>
      {payment.attempts.length > 0 ? (
        <details>
          <summary>Histórico de tentativas ({payment.attempts.length})</summary>
          <ol className="contracts-attempt-list">
            {payment.attempts.map((attempt) => (
              <li key={attempt.id}>
                Tentativa {attempt.attemptNumber} ·{' '}
                {attempt.method === 'PIX' ? 'PIX' : 'Cartão'} ·{' '}
                {paymentStatusLabel(attempt.status)} ·{' '}
                {formatDate(attempt.createdAt)}
                {attempt.simulated ? ' · Staging simulado' : ''}
              </li>
            ))}
          </ol>
        </details>
      ) : null}
      {role === 'CLIENT' && latestAttempt?.status === 'PENDING' ? (
        <div className="contracts-actions">
          <button
            className="auth-button"
            disabled={busy}
            onClick={() => onSimulate(payment.id, latestAttempt.id, 'approval')}
            type="button"
          >
            Simular aprovação no Staging
          </button>
          <button
            className="auth-button auth-button-secondary"
            disabled={busy}
            onClick={() => onSimulate(payment.id, latestAttempt.id, 'decline')}
            type="button"
          >
            Simular recusa
          </button>
        </div>
      ) : null}
      {canStart ? (
        <div className="contracts-actions">
          <button
            className="auth-button"
            disabled={busy}
            onClick={() => onCreate('PIX')}
            type="button"
          >
            Iniciar pagamento via PIX
          </button>
          <button
            className="auth-button auth-button-secondary"
            disabled={busy}
            onClick={() => onCreate('CARD')}
            type="button"
          >
            Iniciar pagamento via cartão
          </button>
        </div>
      ) : null}
      {payment.status === 'FAILED' && role === 'CLIENT' ? (
        <p className="auth-muted">
          A última tentativa falhou. Você pode iniciar uma nova tentativa.
        </p>
      ) : null}
      {payment.status === 'PAID' ? (
        <p className="contracts-simulated-status">
          Etapa aprovada pelo ambiente Staging (simulação).
        </p>
      ) : null}
      {payment.status === 'PENDING' &&
      latestAttempt?.status === 'PROCESSING' ? (
        <p className="auth-muted">Aguardando resposta do gateway...</p>
      ) : null}
    </section>
  );
}
