import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

async function register(
  page: Page,
  role: 'CLIENT' | 'PROVIDER',
  email: string,
  fullName: string,
) {
  await page.goto('/register');
  await page.getByLabel('Tipo de conta').selectOption(role);
  await page.getByLabel('Nome completo').fill(fullName);
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill('E2e!SecurePassword2026');

  if (role === 'PROVIDER') {
    await page.getByLabel('Telefone (opcional)').fill('67999990000');
    await page.getByLabel('Nome profissional ou comercial').fill('Perfil E2E Inicial');
    await page.getByLabel('Descrição dos serviços').fill('Serviços profissionais para teste.');
    await page.getByLabel('Tecnologia e informática').check();
    await page.getByLabel('Presencial').check();
    await page.getByLabel('Remoto').check();
  }

  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByRole('status')).toContainText('Cadastro concluído');
  await page.getByRole('link', { name: 'Ir para login' }).click();
  await page.waitForURL('**/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill('E2e!SecurePassword2026');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(
    page.getByRole('heading', { name: 'Você entrou com sucesso.' }),
  ).toBeVisible();
}

test('prestador gerencia perfil e cliente encontra apenas perfis ativos', async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const suffix = randomUUID();
  const providerEmail = `e2e-provider-profile-${suffix}@juntosefaz.test`;
  const clientEmail = `e2e-provider-search-${suffix}@juntosefaz.test`;
  const professionalName = `Profissional E2E ${suffix.slice(0, 8)}`;

  const baseURL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3000';
  const anonymousContext = await browser.newContext({ baseURL });
  const anonymousPage = await anonymousContext.newPage();
  await anonymousPage.goto('/providers');
  await anonymousPage.waitForURL('**/login');
  expect(new URL(anonymousPage.url()).pathname).toBe('/login');
  await anonymousContext.close();

  const providerContext = await browser.newContext({ baseURL });
  const providerPage = await providerContext.newPage();
  await register(
    providerPage,
    'PROVIDER',
    providerEmail,
    'Prestador Perfil E2E',
  );

  const providerDirectoryApiStatus = await providerPage.evaluate(async () =>
    (await fetch('/api/providers')).status,
  );
  expect(providerDirectoryApiStatus).toBe(403);
  const providerOwnProfileApiStatus = await providerPage.evaluate(async () =>
    (await fetch('/api/providers/me')).status,
  );
  expect(providerOwnProfileApiStatus).toBe(200);

  await providerPage.goto('/providers');
  await providerPage.waitForURL('**/');
  expect(new URL(providerPage.url()).pathname).toBe('/');

  await providerPage.goto('/profile');
  await expect(
    providerPage.getByRole('heading', { name: 'Meu perfil profissional' }),
  ).toBeVisible();
  await providerPage.getByLabel('Nome profissional ou comercial').fill(professionalName);
  await providerPage
    .getByLabel('Descrição dos serviços oferecidos')
    .fill('Instalação, configuração e manutenção de redes empresariais.');
  await providerPage.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(providerPage.getByRole('status')).toContainText('Perfil atualizado.');

  providerPage.once('dialog', async (dialog) => {
    expect(dialog.message()).toContain('Propostas e contratações existentes serão preservadas');
    await dialog.accept();
  });
  await providerPage.getByRole('button', { name: 'Desativar perfil público' }).click();
  await expect(providerPage.getByRole('status')).toContainText('Perfil público desativado.');

  const clientContext = await browser.newContext({ baseURL });
  const clientPage = await clientContext.newPage();
  await register(clientPage, 'CLIENT', clientEmail, 'Cliente Busca E2E');
  await clientPage.goto('/profile');
  await clientPage.waitForURL('**/');
  expect(new URL(clientPage.url()).pathname).toBe('/');

  const clientOwnProfileApiStatus = await clientPage.evaluate(async () =>
    (await fetch('/api/providers/me')).status,
  );
  expect(clientOwnProfileApiStatus).toBe(403);

  await clientPage.goto('/providers');
  await expect(
    clientPage.getByRole('heading', { name: 'Encontrar prestadores' }),
  ).toBeVisible();
  await clientPage.getByLabel('Nome profissional').fill(professionalName);
  await clientPage.getByRole('button', { name: 'Buscar prestadores' }).click();
  await expect(
    clientPage.getByText('Nenhum prestador encontrado para os filtros informados.'),
  ).toBeVisible();

  await providerPage.getByRole('button', { name: 'Reativar perfil público' }).click();
  await expect(providerPage.getByRole('status')).toContainText('Perfil público ativado.');

  await clientPage.getByRole('button', { name: 'Buscar prestadores' }).click();
  const result = clientPage.locator('.request-card').filter({
    has: clientPage.getByRole('heading', { name: professionalName }),
  });
  await expect(result).toBeVisible();
  await result.getByRole('link', { name: 'Ver perfil' }).click();
  await expect(
    clientPage.getByRole('heading', { name: professionalName }),
  ).toBeVisible();
  await expect(
    clientPage.getByText('Instalação, configuração e manutenção de redes empresariais.'),
  ).toBeVisible();
  await expect(clientPage.getByText('67999990000', { exact: true })).toHaveCount(0);

  await clientContext.close();
  await providerContext.close();
});
