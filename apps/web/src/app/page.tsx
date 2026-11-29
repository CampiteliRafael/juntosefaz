import Link from 'next/link';

export default function HomePage() {
  return (
    <main>
      <h1>Juntos e Faz</h1>
      <p>
        Plataforma para conectar clientes e prestadores de serviços.
      </p>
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
    </main>
  );
}
