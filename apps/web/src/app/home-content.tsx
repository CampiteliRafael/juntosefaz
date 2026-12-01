'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import { closeOtherSessions } from '@/lib/auth-client';

export function HomeContent() {
  const { user, loading, signOut } = useAuth();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  return (
    <main>
      <h1>Juntos e Faz</h1>
      <p>Plataforma para conectar clientes e prestadores de serviços.</p>
      {loading ? (
        <p role="status">Verificando sua sessão...</p>
      ) : user ? (
        <section className="home-account">
          <p>Olá, {user.fullName}.</p>
          <p>
            {user.emailVerifiedAt
              ? 'E-mail verificado.'
              : 'A verificação de e-mail está desativada. Sua conta pode ser usada normalmente.'}
          </p>
          <nav className="home-actions" aria-label="Área de trabalho">
            <Link className="auth-button auth-button-link" href="/requests">
              {user.role === 'CLIENT'
                ? 'Minhas solicitações'
                : user.role === 'PROVIDER'
                  ? 'Explorar solicitações'
                  : 'Solicitações'}
            </Link>
            {user.role === 'CLIENT' ? (
              <Link
                className="auth-button auth-button-secondary auth-button-link"
                href="/providers"
              >
                Encontrar prestadores
              </Link>
            ) : user.role === 'PROVIDER' ? (
              <Link
                className="auth-button auth-button-secondary auth-button-link"
                href="/profile"
              >
                Meu perfil profissional
              </Link>
            ) : null}
            {user.role === 'CLIENT' || user.role === 'PROVIDER' ? (
              <>
                <Link
                  className="auth-button auth-button-secondary auth-button-link"
                  href="/contracts"
                >
                  Minhas contratações
                </Link>
                <Link
                  className="auth-button auth-button-secondary auth-button-link"
                  href="/occurrences"
                >
                  Ocorrências
                </Link>
              </>
            ) : (
              <>
                <Link
                  className="auth-button auth-button-secondary auth-button-link"
                  href="/admin/occurrences"
                >
                  Gestão de ocorrências
                </Link>
                <Link
                  className="auth-button auth-button-secondary auth-button-link"
                  href="/admin/refunds"
                >
                  Reembolsos Staging
                </Link>
              </>
            )}
          </nav>
          {notice ? <p role="status">{notice}</p> : null}
          {error ? (
            <p className="auth-error" role="alert">
              {error}
            </p>
          ) : null}
          <button
            className="auth-button auth-button-secondary"
            onClick={async () => {
              setError('');
              setNotice('');
              try {
                const closedCount = await closeOtherSessions();
                setNotice(`${closedCount} outra(s) sessão(ões) encerrada(s).`);
              } catch (cause) {
                setError(
                  cause instanceof Error
                    ? cause.message
                    : 'Não foi possível encerrar as outras sessões.',
                );
              }
            }}
            type="button"
          >
            Encerrar outras sessões
          </button>
          <button
            className="auth-button"
            onClick={async () => {
              setError('');
              try {
                await signOut();
              } catch (cause) {
                setError(
                  cause instanceof Error
                    ? cause.message
                    : 'Não foi possível encerrar a sessão.',
                );
              }
            }}
            type="button"
          >
            Sair
          </button>
        </section>
      ) : (
        <nav className="home-actions" aria-label="Acesso à plataforma">
          <Link className="auth-button auth-button-link" href="/login">
            Entrar
          </Link>
          <Link
            className="auth-button auth-button-secondary auth-button-link"
            href="/register"
          >
            Criar conta
          </Link>
        </nav>
      )}
    </main>
  );
}
