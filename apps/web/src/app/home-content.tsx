'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/components/auth-provider';

export function HomeContent() {
  const { user, loading, signOut } = useAuth();
  const [error, setError] = useState('');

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
          {error ? (
            <p className="auth-error" role="alert">
              {error}
            </p>
          ) : null}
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
