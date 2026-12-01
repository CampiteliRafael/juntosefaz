import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

function uniqueCredentials() {
  return {
    fullName: 'Pessoa Teste E2E',
    email: `e2e-${randomUUID()}@juntosefaz.test`,
    password: 'E2e!SecurePassword2026',
  };
}

async function registerClient(page: import('@playwright/test').Page) {
  const account = uniqueCredentials();
  await page.goto('/register');
  await page.getByLabel('Tipo de conta').selectOption('CLIENT');
  await page.getByLabel('Nome completo').fill(account.fullName);
  await page.getByLabel('E-mail').fill(account.email);
  await page.getByLabel('Senha').fill(account.password);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByRole('status')).toContainText('Cadastro concluído');
  return account;
}

async function loginWith(
  page: import('@playwright/test').Page,
  account: ReturnType<typeof uniqueCredentials>,
) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(account.email);
  await page.getByLabel('Senha').fill(account.password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL('**/requests');
}

function contrastRatio(foreground: string, background: string) {
  const luminance = (color: string) => {
    const channels = color.match(/[\d.]+/g);
    if (!channels || channels.length < 3) {
      throw new Error(`Unsupported CSS color: ${color}`);
    }

    const [red, green, blue] = channels.slice(0, 3).map((value) => {
      const channel = Number(value) / 255;
      return channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4;
    });

    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };

  const foregroundLuminance = luminance(foreground);
  const backgroundLuminance = luminance(background);
  return (
    (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
    (Math.min(foregroundLuminance, backgroundLuminance) + 0.05)
  );
}

test.describe('autenticação web', () => {
  test('lista de solicitações distingue carregamento, falha e vazio', async ({
    page,
  }) => {
    const account = await registerClient(page);
    await page.getByRole('link', { name: 'Ir para login' }).click();
    await loginWith(page, account);

    let listMode: 'loading' | 'error' | 'empty' = 'loading';
    await page.route('**/api/service-requests**', async (route) => {
      if (route.request().method() !== 'GET') {
        await route.continue();
        return;
      }
      if (listMode === 'loading') {
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
      if (listMode === 'error') {
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Service unavailable' }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [],
          pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
        }),
      });
    });

    await page.goto('/requests');
    await expect(page.locator('.requests-loading')).toBeVisible();

    listMode = 'error';
    await page.goto('/requests');
    await expect(page.locator('.requests-error')).toContainText(
      'Não foi possível carregar a lista.',
    );

    listMode = 'empty';
    await page.getByRole('button', { name: 'Tentar novamente' }).click();
    await expect(page.locator('.requests-empty')).toBeVisible();
  });

  test('contador indisponível não é apresentado como zero', async ({
    page,
  }) => {
    const account = await registerClient(page);
    await page.getByRole('link', { name: 'Ir para login' }).click();
    await loginWith(page, account);

    await page.route('**/api/notifications/unread-count', async (route) => {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Service unavailable' }),
      });
    });

    await page.goto('/');
    await expect(page.locator('.notification-count-error')).toHaveText(
      'Contagem indisponível',
    );
  });

  test('falha temporária ao consultar sessão não redireciona visitante e permite tentar novamente', async ({
    page,
  }) => {
    let attempts = 0;
    await page.route('**/api/auth/me', async (route) => {
      attempts += 1;
      if (attempts === 1) {
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Service unavailable' }),
        });
        return;
      }
      await route.continue();
    });

    await page.goto('/');
    await expect(page.locator('.session-error-banner')).toContainText(
      'Não foi possível verificar sua sessão.',
    );
    await expect(
      page.getByRole('heading', {
        name: 'O serviço que você precisa. A oportunidade que você procura.',
      }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Tentar novamente' }).click();
    await expect(page.locator('.session-error-banner')).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: 'Começar agora' }),
    ).toBeVisible();
    expect(attempts).toBeGreaterThanOrEqual(2);
  });

  test('visitante encontra a página pública e os caminhos de acesso', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(
      page.getByRole('heading', {
        name: 'O serviço que você precisa. A oportunidade que você procura.',
      }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Começar agora' }),
    ).toHaveAttribute('href', '/register');
    await expect(
      page.getByRole('link', { name: 'Já tenho uma conta' }),
    ).toHaveAttribute('href', '/login');
    await expect(
      page.getByRole('heading', {
        name: 'Do primeiro contato ao serviço realizado.',
      }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', {
        name: 'Diferentes necessidades. Talentos diversos.',
      }),
    ).toBeVisible();
    const pageWidth = await page
      .locator('body')
      .evaluate((body) => body.scrollWidth);
    expect(pageWidth).toBeLessThanOrEqual(390);
  });

  test('landing mantém contraste AA e foco perceptível por teclado', async ({
    page,
  }) => {
    await page.goto('/');

    const proofText = await page
      .locator('.public-proof-strip span')
      .first()
      .evaluate((element) => {
        const color = getComputedStyle(element).color;
        let parent = element.parentElement;
        let background = getComputedStyle(document.body).backgroundColor;
        while (parent) {
          const candidate = getComputedStyle(parent).backgroundColor;
          if (candidate !== 'rgba(0, 0, 0, 0)' && candidate !== 'transparent') {
            background = candidate;
            break;
          }
          parent = parent.parentElement;
        }
        return { color, background };
      });
    expect(
      contrastRatio(proofText.color, proofText.background),
    ).toBeGreaterThanOrEqual(4.5);

    const focusedIndicator = async () =>
      page.evaluate(() => {
        const element = document.activeElement;
        const style = getComputedStyle(element);
        let parent = element.parentElement;
        let background = getComputedStyle(document.body).backgroundColor;
        while (parent) {
          const candidate = getComputedStyle(parent).backgroundColor;
          if (candidate !== 'rgba(0, 0, 0, 0)' && candidate !== 'transparent') {
            background = candidate;
            break;
          }
          parent = parent.parentElement;
        }
        return {
          background,
          color: style.outlineColor,
          style: style.outlineStyle,
          width: Number.parseFloat(style.outlineWidth),
        };
      });

    await page.keyboard.press('Tab');
    const brandFocus = await focusedIndicator();
    expect(brandFocus.style).toBe('solid');
    expect(brandFocus.width).toBeGreaterThanOrEqual(2);
    expect(
      contrastRatio(brandFocus.color, brandFocus.background),
    ).toBeGreaterThanOrEqual(3);

    let ctaFocused = false;
    for (let attempt = 0; attempt < 30; attempt += 1) {
      ctaFocused = await page
        .locator('.public-button-light')
        .evaluate((element) => element === document.activeElement);
      if (ctaFocused) {
        break;
      }
      await page.keyboard.press('Tab');
    }
    expect(ctaFocused).toBe(true);

    const ctaFocus = await focusedIndicator();
    expect(ctaFocus.width).toBeGreaterThanOrEqual(2);
    expect(
      contrastRatio(ctaFocus.color, ctaFocus.background),
    ).toBeGreaterThanOrEqual(3);
  });

  test('cliente é direcionado à área de solicitações e logout retorna ao login', async ({
    page,
    context,
  }) => {
    const account = await registerClient(page);
    await expect(page.getByRole('status')).toContainText(
      'verificação de e-mail está desativada',
    );
    await page.getByRole('link', { name: 'Ir para login' }).click();
    await loginWith(page, account);

    await expect(
      page.getByRole('heading', { name: 'Minhas solicitações' }),
    ).toBeVisible();
    const sessionCookie = (await context.cookies()).find(
      (cookie) => cookie.name === 'juntosefaz_session',
    );
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.httpOnly).toBe(true);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('link', { name: 'Início' }).click();
    await expect(
      page.getByRole('heading', {
        name: `Olá, ${account.fullName.split(' ')[0]}.`,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Por onde deseja começar?' }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Publicar uma solicitação/ }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Encontrar prestadores/ }),
    ).toBeVisible();
    const dashboardWidth = await page
      .locator('body')
      .evaluate((body) => body.scrollWidth);
    expect(dashboardWidth).toBeLessThanOrEqual(390);
    await page.goto('/login');
    await page.waitForURL('**/requests');
    await expect(
      page.getByRole('heading', { name: 'Minhas solicitações' }),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Início' }).click();
    await page.getByRole('button', { name: 'Sair' }).click();
    await page.waitForURL('**/login');
    await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
    await expect(page.getByLabel('E-mail')).toBeVisible();
    await expect(page.getByLabel('Senha')).toBeVisible();
    expect(
      (await context.cookies()).some(
        (cookie) => cookie.name === 'juntosefaz_session',
      ),
    ).toBe(false);
  });

  test('prestador é direcionado à área de oportunidades após login', async ({
    page,
  }) => {
    const account = uniqueCredentials();
    await page.goto('/register');
    await page.getByLabel('Tipo de conta').selectOption('PROVIDER');
    await page.getByLabel('Nome completo').fill(account.fullName);
    await page.getByLabel('E-mail').fill(account.email);
    await page.getByLabel('Senha').fill(account.password);
    await page
      .getByLabel('Nome profissional ou comercial')
      .fill('Prestador E2E');
    await page
      .getByLabel('Descrição dos serviços')
      .fill('Serviços de teste para validar o fluxo de autenticação.');
    await page.getByLabel('Presencial').check();
    await page.getByRole('button', { name: 'Criar conta' }).click();
    await expect(page.getByRole('status')).toContainText('Cadastro concluído');
    await page.getByRole('link', { name: 'Ir para login' }).click();

    await loginWith(page, account);
    await expect(
      page.getByRole('heading', { name: 'Solicitações disponíveis' }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Minhas propostas' }),
    ).toBeVisible();
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Por onde deseja começar?' }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Encontrar oportunidades/ }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Perfil profissional/ }),
    ).toBeVisible();
  });

  test('rota protegida redireciona visitante não autenticado para login', async ({
    page,
  }) => {
    await page.goto('/requests');
    await page.waitForURL('**/login');
    await expect(page.getByLabel('E-mail')).toBeVisible();
  });

  test('recusa credenciais inválidas sem criar sessão autenticada', async ({
    page,
    context,
  }) => {
    await page.goto('/login');
    await page
      .getByLabel('E-mail')
      .fill(`missing-${randomUUID()}@juntosefaz.test`);
    await page.getByLabel('Senha').fill('Incorrect!Password2026');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(
      page.getByText('Invalid email or password.', { exact: true }),
    ).toBeVisible();
    expect(
      (await context.cookies()).some(
        (cookie) => cookie.name === 'juntosefaz_session',
      ),
    ).toBe(false);
  });

  test('persiste a sessão e revoga outra sessão autenticada', async ({
    page,
    browser,
  }) => {
    const account = await registerClient(page);
    await page.getByRole('link', { name: 'Ir para login' }).click();
    await loginWith(page, account);
    await expect(
      page.getByRole('heading', { name: 'Minhas solicitações' }),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Minhas solicitações' }),
    ).toBeVisible();

    const secondContext = await browser.newContext();
    const secondPage = await secondContext.newPage();
    await loginWith(secondPage, account);
    await expect(
      secondPage.getByRole('heading', { name: 'Minhas solicitações' }),
    ).toBeVisible();

    await page.goto('/');
    await page.getByRole('button', { name: 'Encerrar outras sessões' }).click();
    await expect(page.getByRole('status')).toContainText(
      '1 outra(s) sessão(ões) encerrada(s).',
    );

    await secondPage.reload();
    await expect(secondPage).toHaveURL(/\/login$/);
    await expect(secondPage.getByLabel('E-mail')).toBeVisible();
    await secondContext.close();
  });
});
