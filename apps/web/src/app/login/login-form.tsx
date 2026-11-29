'use client';

import { useState, type FormEvent } from 'react';
import { useAuth } from '@/components/auth-provider';
import { login } from '@/lib/auth-client';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { user, refresh, signOut } = useAuth();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setPending(true);
    try {
      await login({ email, password });
      await refresh();
      setPassword('');
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível entrar. Tente novamente.',
      );
    } finally {
      setPending(false);
    }
  }

  if (user) {
    return (
      <div className="auth-feedback" role="status">
        <h2>Você entrou com sucesso.</h2>
        <p>Olá, {user.fullName}.</p>
        <p>
          {user.emailVerifiedAt
            ? 'Seu endereço de e-mail está verificado.'
            : 'A verificação de e-mail está desativada nesta versão. Você pode usar a plataforma normalmente.'}
        </p>
        {error ? (
          <p className="auth-error" role="alert">
            {error}
          </p>
        ) : null}
        <button
          className="auth-button auth-button-secondary"
          type="button"
          onClick={async () => {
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
        >
          Sair
        </button>
      </div>
    );
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <label htmlFor="email">E-mail</label>
      <input
        autoComplete="email"
        id="email"
        name="email"
        onChange={(event) => setEmail(event.target.value)}
        required
        type="email"
        value={email}
      />
      <label htmlFor="password">Senha</label>
      <input
        autoComplete="current-password"
        id="password"
        name="password"
        onChange={(event) => setPassword(event.target.value)}
        required
        type="password"
        value={password}
      />
      {error ? (
        <p className="auth-error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="auth-button" disabled={pending} type="submit">
        {pending ? 'Entrando...' : 'Entrar'}
      </button>
      <p className="auth-muted">
        Recuperação de senha: simulação desativada nesta versão.
      </p>
    </form>
  );
}
