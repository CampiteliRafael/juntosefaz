import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

function uniqueCredentials() {
  return {
    fullName: 'Pessoa Teste E2E',
    email: `e2e-${randomUUID()}@juntosefaz.test`,
    password: 'E2e!SecurePassword2026',
  };
}

test.describe('autenticação web', () => {
  test('cadastra cliente, permite login sem e-mail verificado e encerra a sessão', async ({
    page,
    context,
  }) => {
    const account = uniqueCredentials();

    await page.goto('/register');
    await page.getByLabel('Tipo de conta').selectOption('CLIENT');
    await page.getByLabel('Nome completo').fill(account.fullName);
    await page.getByLabel('E-mail').fill(account.email);
    await page.getByLabel('Senha').fill(account.password);
    await page.getByRole('button', { name: 'Criar conta' }).click();

    await expect(page.getByRole('status')).toContainText('Cadastro concluído');
    await expect(page.getByRole('status')).toContainText(
      'verificação de e-mail está desativada',
    );

    await page.getByRole('link', { name: 'Ir para login' }).click();
    await page.waitForURL('**/login');
    await expect(page.getByLabel('Senha')).toBeVisible();
    await page.getByLabel('E-mail').fill(account.email);
    await page.getByLabel('Senha').fill(account.password);
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(
      page.getByRole('heading', { name: 'Você entrou com sucesso.' }),
    ).toBeVisible();
    await page.goto('/');
    await expect(page.getByText(`Olá, ${account.fullName}.`)).toBeVisible();
    await expect(
      page.getByText(/A verificação de e-mail está desativada/),
    ).toBeVisible();

    const sessionCookie = (await context.cookies()).find(
      (cookie) => cookie.name === 'juntosefaz_session',
    );
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.httpOnly).toBe(true);

    await page.getByRole('button', { name: 'Sair' }).click();
    await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Criar conta' })).toBeVisible();
    expect(
      (await context.cookies()).some(
        (cookie) => cookie.name === 'juntosefaz_session',
      ),
    ).toBe(false);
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
    const account = uniqueCredentials();

    await page.goto('/register');
    await page.getByLabel('Tipo de conta').selectOption('CLIENT');
    await page.getByLabel('Nome completo').fill(account.fullName);
    await page.getByLabel('E-mail').fill(account.email);
    await page.getByLabel('Senha').fill(account.password);
    await page.getByRole('button', { name: 'Criar conta' }).click();
    await page.getByRole('link', { name: 'Ir para login' }).click();
    await page.waitForURL('**/login');
    await expect(page.getByLabel('Senha')).toBeVisible();

    await page.getByLabel('E-mail').fill(account.email);
    await page.getByLabel('Senha').fill(account.password);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(
      page.getByRole('heading', { name: 'Você entrou com sucesso.' }),
    ).toBeVisible();
    await page.goto('/');
    await expect(page.getByText(`Olá, ${account.fullName}.`)).toBeVisible();

    await page.reload();
    await expect(page.getByText(`Olá, ${account.fullName}.`)).toBeVisible();

    const secondContext = await browser.newContext();
    const secondPage = await secondContext.newPage();
    await secondPage.goto('/login');
    await secondPage.getByLabel('E-mail').fill(account.email);
    await secondPage.getByLabel('Senha').fill(account.password);
    await secondPage.getByRole('button', { name: 'Entrar' }).click();
    await expect(
      secondPage.getByRole('heading', { name: 'Você entrou com sucesso.' }),
    ).toBeVisible();
    await secondPage.goto('/');
    await expect(
      secondPage.getByText(`Olá, ${account.fullName}.`),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Encerrar outras sessões' }).click();
    await expect(page.getByRole('status')).toContainText(
      '1 outra(s) sessão(ões) encerrada(s).',
    );

    await secondPage.reload();
    await expect(
      secondPage.getByRole('link', { name: 'Entrar' }),
    ).toBeVisible();
    await secondContext.close();
  });
});
