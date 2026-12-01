'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import { closeOtherSessions } from '@/lib/auth-client';

const clientLinks = [
  {
    title: 'Publicar uma solicitação',
    description: 'Explique o que precisa e receba propostas de profissionais.',
    href: '/requests',
    action: 'Criar solicitação',
    marker: '01',
  },
  {
    title: 'Encontrar prestadores',
    description:
      'Explore perfis profissionais e encontre quem combina com seu projeto.',
    href: '/providers',
    action: 'Explorar profissionais',
    marker: '02',
  },
  {
    title: 'Minhas contratações',
    description: 'Acompanhe serviços contratados e as etapas de pagamento.',
    href: '/contracts',
    action: 'Acompanhar',
    marker: '03',
  },
  {
    title: 'Notificações',
    description: 'Veja atualizações e novidades das suas solicitações.',
    href: '/notifications',
    action: 'Ver notificações',
    marker: '04',
  },
];

const providerLinks = [
  {
    title: 'Encontrar oportunidades',
    description:
      'Descubra solicitações abertas que combinam com seus serviços.',
    href: '/requests',
    action: 'Ver oportunidades',
    marker: '01',
  },
  {
    title: 'Minhas propostas',
    description:
      'Acompanhe propostas enviadas, prazos e respostas dos clientes.',
    href: '/proposals',
    action: 'Acompanhar propostas',
    marker: '02',
  },
  {
    title: 'Minhas contratações',
    description: 'Organize os serviços aceitos e acompanhe cada etapa.',
    href: '/contracts',
    action: 'Ver contratações',
    marker: '03',
  },
  {
    title: 'Perfil profissional',
    description:
      'Mantenha sua apresentação e informações profissionais atualizadas.',
    href: '/profile',
    action: 'Editar perfil',
    marker: '04',
  },
  {
    title: 'Notificações',
    description: 'Fique por dentro das atualizações da plataforma.',
    href: '/notifications',
    action: 'Ver notificações',
    marker: '05',
  },
];

const categories = [
  'Tecnologia e informática',
  'Reformas e reparos',
  'Limpeza e manutenção',
  'Design e comunicação',
  'Aulas e consultoria',
  'Outros serviços',
];

export function HomeContent() {
  const { user, loading, signOut } = useAuth();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleCloseOtherSessions() {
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
  }

  async function handleSignOut() {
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
  }

  if (!user) {
    return (
      <main className="home-public" id="inicio">
        <header className="public-header">
          <Link
            className="public-brand"
            href="/"
            aria-label="Juntos e Faz, início"
          >
            <span className="brand-mark" aria-hidden="true">
              J
            </span>
            <span>
              juntos<span className="brand-accent">e</span>faz
            </span>
          </Link>
          <nav className="public-nav" aria-label="Navegação principal">
            <a href="#como-funciona">Como funciona</a>
            <a href="#categorias">Categorias</a>
          </nav>
          <div className="public-header-actions">
            <Link className="public-login-link" href="/login">
              Entrar
            </Link>
            <Link
              className="public-button public-button-small"
              href="/register"
            >
              Criar conta
            </Link>
          </div>
        </header>

        <section className="public-hero" aria-labelledby="public-hero-title">
          <div className="public-hero-copy">
            <span className="eyebrow">
              <span className="eyebrow-dot" /> Conexões que viram realizações
            </span>
            <h1 id="public-hero-title">
              O serviço que você precisa. A oportunidade que você procura.
            </h1>
            <p className="public-hero-description">
              Um espaço para aproximar pessoas e profissionais que sabem fazer
              acontecer. Publique uma necessidade ou encontre novas
              oportunidades para o seu trabalho.
            </p>
            <div className="public-hero-actions">
              <Link className="public-button" href="/register">
                Começar agora <span aria-hidden="true">↗</span>
              </Link>
              <Link className="public-text-link" href="/login">
                Já tenho uma conta <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="public-hero-note">
              Cadastro para clientes e prestadores de serviços.
            </p>
          </div>
          <div
            className="public-hero-art"
            role="img"
            aria-label="Ilustração conceitual de conexão entre clientes e profissionais"
          >
            <div className="hero-orbit hero-orbit-one" />
            <div className="hero-orbit hero-orbit-two" />
            <div className="hero-center">
              <span className="hero-center-symbol">
                J<span>+</span>F
              </span>
              <span>
                Conexões reais,
                <br />
                trabalho em movimento.
              </span>
            </div>
            <div className="hero-float hero-float-top">
              <span className="float-icon">↗</span>
              <span>
                <strong>Novas possibilidades</strong>
                <small>Para quem precisa e para quem faz</small>
              </span>
            </div>
            <div className="hero-float hero-float-bottom">
              <span className="float-icon float-icon-soft">✓</span>
              <span>
                <strong>Do pedido à realização</strong>
                <small>Uma jornada em um só lugar</small>
              </span>
            </div>
          </div>
        </section>

        {loading ? (
          <p className="public-session-status" role="status">
            Verificando sua sessão...
          </p>
        ) : null}

        <section
          className="public-proof-strip"
          aria-label="Como a plataforma conecta pessoas"
        >
          <div>
            <strong>Para clientes</strong>
            <span>Encontre profissionais para sua necessidade.</span>
          </div>
          <div>
            <strong>Para prestadores</strong>
            <span>Apresente seu trabalho e encontre oportunidades.</span>
          </div>
          <div>
            <strong>Uma jornada organizada</strong>
            <span>Solicitações, propostas e contratações reunidas.</span>
          </div>
        </section>

        <section className="public-section" id="como-funciona">
          <div className="public-section-heading">
            <span className="eyebrow">Simples para começar</span>
            <h2>Do primeiro contato ao serviço realizado.</h2>
            <p>Uma experiência organizada para os dois lados da conexão.</p>
          </div>
          <div className="public-steps">
            <article className="public-step">
              <span className="step-number">01</span>
              <h3>Conte o que você precisa</h3>
              <p>
                O cliente descreve o serviço, informa detalhes e publica uma
                solicitação.
              </p>
            </article>
            <article className="public-step">
              <span className="step-number">02</span>
              <h3>Conecte-se com profissionais</h3>
              <p>
                Prestadores encontram oportunidades e enviam propostas com preço
                e prazo.
              </p>
            </article>
            <article className="public-step">
              <span className="step-number">03</span>
              <h3>Acompanhe a contratação</h3>
              <p>
                Após o aceite, cliente e prestador acompanham a execução e as
                etapas do serviço.
              </p>
            </article>
          </div>
        </section>

        <section className="public-categories" id="categorias">
          <div className="public-section-heading">
            <span className="eyebrow">Possibilidades</span>
            <h2>Diferentes necessidades. Talentos diversos.</h2>
            <p>
              Explore as categorias disponíveis para solicitações e perfis
              profissionais.
            </p>
          </div>
          <div className="public-category-grid">
            {categories.map((category, index) => (
              <div className="public-category" key={category}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <strong>{category}</strong>
                <span aria-hidden="true">↗</span>
              </div>
            ))}
          </div>
        </section>

        <section className="public-final-cta">
          <div>
            <span className="eyebrow">Vamos começar?</span>
            <h2>O próximo passo pode começar aqui.</h2>
            <p>Crie sua conta e participe da comunidade Juntos e Faz.</p>
          </div>
          <Link className="public-button public-button-light" href="/register">
            Criar minha conta <span aria-hidden="true">↗</span>
          </Link>
        </section>

        <footer className="public-footer">
          <Link className="public-brand public-brand-footer" href="/">
            <span className="brand-mark" aria-hidden="true">
              J
            </span>
            <span>
              juntos<span className="brand-accent">e</span>faz
            </span>
          </Link>
          <span>Conectando quem precisa a quem faz.</span>
          <span>© {new Date().getFullYear()} Juntos e Faz</span>
        </footer>
      </main>
    );
  }

  const isClient = user.role === 'CLIENT';
  const isProvider = user.role === 'PROVIDER';
  const cards = isClient ? clientLinks : isProvider ? providerLinks : [];
  const roleLabel = isClient
    ? 'Área do cliente'
    : isProvider
      ? 'Área do prestador'
      : 'Área administrativa';
  const description = isClient
    ? 'Organize suas solicitações, encontre profissionais e acompanhe suas contratações.'
    : isProvider
      ? 'Encontre oportunidades, acompanhe suas propostas e mantenha seu perfil profissional em dia.'
      : 'Consulte e conduza ocorrências, decisões e prazos administrativos.';

  return (
    <main className="home-private">
      <header className="private-header">
        <Link className="public-brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            J
          </span>
          <span>
            juntos<span className="brand-accent">e</span>faz
          </span>
        </Link>
        <nav className="private-nav" aria-label="Navegação da área autenticada">
          <Link href="/notifications">Notificações</Link>
          {isClient ? <Link href="/requests">Solicitações</Link> : null}
          {isProvider ? <Link href="/requests">Oportunidades</Link> : null}
          {isProvider ? <Link href="/profile">Meu perfil</Link> : null}
          {isClient || isProvider ? (
            <Link href="/contracts">Contratações</Link>
          ) : null}
          {isClient || isProvider ? (
            <Link href="/occurrences">Ocorrências</Link>
          ) : null}
          {user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' ? (
            <Link href="/admin/occurrences">Painel de ocorrências</Link>
          ) : null}
          {user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' ? (
            <Link href="/admin/users">Consultar usuários</Link>
          ) : null}
          {user.role === 'SUPER_ADMIN' ? (
            <Link href="/admin/accounts">Contas administrativas</Link>
          ) : null}
        </nav>
        <div className="private-user">
          <span className="private-avatar" aria-hidden="true">
            {user.fullName.trim().charAt(0).toUpperCase()}
          </span>
          <span className="private-user-name">{user.fullName}</span>
        </div>
      </header>

      <section className="private-welcome">
        <div>
          <span className="eyebrow">{roleLabel}</span>
          <h1>Olá, {user.fullName.split(' ')[0]}.</h1>
          <p>{description}</p>
        </div>
        <div className="private-welcome-mark" aria-hidden="true">
          J<span>+</span>F
        </div>
      </section>

      {isClient || isProvider ? (
        <section
          className="private-shortcuts"
          aria-labelledby="private-shortcuts-title"
        >
          <div className="private-section-heading">
            <div>
              <span className="eyebrow">Seu espaço de trabalho</span>
              <h2 id="private-shortcuts-title">Por onde deseja começar?</h2>
            </div>
            <span className="private-role-chip">
              {isClient ? 'Cliente' : 'Prestador'}
            </span>
          </div>
          <div className="private-card-grid">
            {cards.map((card) => (
              <Link
                className="private-action-card"
                href={card.href}
                key={card.href}
              >
                <span className="private-card-marker">{card.marker}</span>
                <span className="private-card-arrow" aria-hidden="true">
                  ↗
                </span>
                <h3>{card.title}</h3>
                <p>{card.description}</p>
                <span className="private-card-action">
                  {card.action} <span aria-hidden="true">→</span>
                </span>
              </Link>
            ))}
          </div>
          {isClient ? (
            <p className="private-context-note">
              As propostas recebidas ficam disponíveis dentro do detalhe de cada
              solicitação.
            </p>
          ) : null}
        </section>
      ) : (
        <section className="private-admin-notice">
          <span className="eyebrow">Disponibilidade</span>
          <h2>Área administrativa em preparação.</h2>
          <p>
            Esta conta não possui, nesta versão, uma central administrativa
            disponível na interface web. As permissões continuam sendo aplicadas
            pela API.
          </p>
          <Link className="public-button" href="/notifications">
            Consultar notificações
          </Link>
        </section>
      )}

      {notice ? (
        <p className="requests-notice" role="status">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p className="auth-error" role="alert">
          {error}
        </p>
      ) : null}
      <footer className="private-footer">
        <span>Juntos e Faz · Sua jornada em um só lugar.</span>
        <div>
          <button
            className="private-footer-button"
            onClick={() => void handleCloseOtherSessions()}
            type="button"
          >
            Encerrar outras sessões
          </button>
          <button
            className="private-footer-button"
            onClick={() => void handleSignOut()}
            type="button"
          >
            Sair
          </button>
        </div>
      </footer>
    </main>
  );
}
