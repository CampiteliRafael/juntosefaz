'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/components/auth-provider';
import { login } from '@/lib/auth-client';

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { user, loading, refresh } = useAuth();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);

  useEffect(() => {
    setPasswordChanged(
      new URLSearchParams(window.location.search).get('passwordChanged') ===
        '1',
    );
  }, []);

  useEffect(() => {
    if (loading || !user) return;

    if (user.passwordChangeRequired) {
      router.replace('/auth/initial-password');
      return;
    }

    router.replace(
      user.role === 'CLIENT' || user.role === 'PROVIDER' ? '/requests' : '/',
    );
  }, [loading, user, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setPending(true);
    try {
      const result = await login({ email, password });
      setPassword('');
      // The login response confirms the credentials, but the protected layout
      // reads the session from AuthProvider. Refresh it before navigating so
      // the layout never sees a stale unauthenticated user and redirects back
      // to /login while the initial-password route is mounting.
      await refresh();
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

  if (loading || user) {
    return (
      <div className="auth-feedback" role="status">
        Redirecionando para sua área...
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
      {passwordChanged ? (
        <p className="auth-muted" role="status">
          Senha alterada. Entre usando sua nova senha.
        </p>
      ) : null}
      <button className="auth-button" disabled={pending} type="submit">
        {pending ? 'Entrando...' : 'Entrar'}
      </button>
      <p className="auth-muted">
        Recuperação de senha: simulação desativada nesta versão.
      </p>
      <Link href="/account-review">Solicitar revisão de bloqueio</Link>
    </form>
  );
}
