'use client';

import Link from 'next/link';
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
} from '@/lib/contract-client';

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
  const { user, loading: authLoading } = useAuth();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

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
    void refresh();
  }, [refresh]);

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

  if (authLoading || loading) {
    return (
      <main className="requests-page">
        <p role="status">Carregando suas contratações...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="requests-page">
        <section className="requests-panel">
          <h1>Acesse sua conta</h1>
          <Link href="/login">Entrar</Link>
        </section>
      </main>
    );
  }

  if (user.role !== 'CLIENT' && user.role !== 'PROVIDER') {
    return (
      <main className="requests-page">
        <section className="requests-panel">
          <h1>Área indisponível</h1>
          <p>Esta área é destinada a clientes e prestadores.</p>
          <Link href="/">Voltar ao início</Link>
        </section>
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
      </header>

      <p className="contracts-simulation-note">
        Gateway Juntos Se Faz Staging: as aprovações exibidas nesta demonstração
        são simuladas e não representam recebimento ou movimentação financeira real.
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
                <article className="request-card contract-card" key={contract.id}>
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
                            simulatePaymentAction(
                              paymentId,
                              attemptId,
                              action,
                            ),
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
                            simulatePaymentAction(
                              paymentId,
                              attemptId,
                              action,
                            ),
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

                  {user.role === 'CLIENT' &&
                  contract.status === 'AWAITING_FINAL_PAYMENT' &&
                  contract.finalPaymentReminderAt ? (
                    <p className="contracts-overdue-note" role="status">
                      O prazo de 24 horas para o pagamento do saldo terminou.
                      O pagamento continua pendente e a contratação não é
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
    stage === 'INITIAL'
      ? 'AWAITING_INITIAL_PAYMENT'
      : 'AWAITING_FINAL_PAYMENT';
  const canStart =
    role === 'CLIENT' &&
    contract.status === expectedContractStatus &&
    payment.status !== 'PAID' &&
    !activeAttempt &&
    new Date(payment.dueAt).getTime() > Date.now();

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
      {role === 'CLIENT' && activeAttempt && latestAttempt?.gatewayPaymentId ? (
        <div className="contracts-actions">
          <button
            className="auth-button"
            disabled={busy}
            onClick={() =>
              onSimulate(payment.id, latestAttempt.id, 'approval')
            }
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
      {payment.status === 'PENDING' && latestAttempt?.status === 'PROCESSING' ? (
        <p className="auth-muted">Aguardando resposta do gateway...</p>
      ) : null}
    </section>
  );
}
