'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import {
  listAdminContractRefunds,
  simulateAdminRefund,
  type AdminContractRefund,
} from '@/lib/contract-client';

function money(amountCents: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(amountCents / 100);
}

export function AdminRefundWorkspace() {
  const { user, loading: authLoading } = useAuth();
  const [refunds, setRefunds] = useState<AdminContractRefund[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    setError('');
    try {
      setRefunds(await listAdminContractRefunds());
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível carregar os reembolsos.',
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

  async function simulate(refundId: string, action: 'confirmation' | 'decline') {
    setBusyId(refundId);
    setError('');
    setNotice('');
    try {
      await simulateAdminRefund(refundId, action);
      setNotice(
        action === 'confirmation'
          ? 'O Staging confirmou a simulação do reembolso.'
          : 'O Staging registrou a recusa simulada do reembolso.',
      );
      await refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível simular a operação de reembolso.',
      );
    } finally {
      setBusyId('');
    }
  }

  if (authLoading || loading) {
    return (
      <main className="requests-page">
        <p role="status">Carregando reembolsos...</p>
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
          <h1>Acompanhamento de reembolsos</h1>
          <p>
            Operações simuladas do Gateway Staging. Nenhuma ação movimenta
            dinheiro real.
          </p>
        </div>
        <Link
          className="auth-button auth-button-secondary auth-button-link"
          href="/admin/occurrences"
        >
          Gestão de ocorrências
        </Link>
      </header>

      {error ? <p className="auth-error" role="alert">{error}</p> : null}
      {notice ? <p className="requests-notice" role="status">{notice}</p> : null}

      <section className="requests-panel">
        <h2>Solicitações pendentes ({refunds.length})</h2>
        {refunds.length === 0 ? (
          <p className="auth-muted">Não há reembolsos pendentes.</p>
        ) : (
          <div className="requests-list">
            {refunds.map((refund) => (
              <article className="request-card" key={refund.id}>
                <div className="request-card-heading">
                  <h3>{refund.contract.serviceRequest.title}</h3>
                  <span className="request-status">{refund.status}</span>
                </div>
                <p>Valor solicitado: {money(refund.amountCents)}</p>
                <p>
                  Cliente: {refund.contract.client.fullName} · Prestador:{' '}
                  {refund.contract.provider.fullName}
                </p>
                <p>{refund.reason}</p>
                <p className="auth-muted">
                  Ambiente: {refund.environment} · Simulado: {refund.simulated ? 'Sim' : 'Não'}
                </p>
                {refund.status === 'PENDING' && refund.gatewayRefundId ? (
                  <div className="contracts-actions">
                    <button
                      className="auth-button"
                      disabled={busyId === refund.id}
                      onClick={() => void simulate(refund.id, 'confirmation')}
                      type="button"
                    >
                      Simular confirmação do estorno
                    </button>
                    <button
                      className="auth-button auth-button-secondary"
                      disabled={busyId === refund.id}
                      onClick={() => void simulate(refund.id, 'decline')}
                      type="button"
                    >
                      Simular recusa
                    </button>
                  </div>
                ) : (
                  <p className="auth-muted">
                    Requer acompanhamento operacional: não há uma tentativa Staging pendente disponível.
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
