import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

function credentials(prefix: string) {
  return {
    fullName: `Pessoa ${prefix} E2E`,
    email: `e2e-${prefix.toLowerCase()}-${randomUUID()}@juntosefaz.test`,
    password: 'E2e!SecurePassword2026',
  };
}

function futureLocalDateTime(daysAhead: number): string {
  const date = new Date(Date.now() + daysAhead * 24 * 60 * 60_000);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

async function registerClient(
  page: Page,
  account: ReturnType<typeof credentials>,
) {
  await page.goto('/register');
  await page.getByLabel('Tipo de conta').selectOption('CLIENT');
  await page.getByLabel('Nome completo').fill(account.fullName);
  await page.getByLabel('E-mail').fill(account.email);
  await page.getByLabel('Senha').fill(account.password);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await page.getByRole('link', { name: 'Ir para login' }).click();
  await page.waitForURL('**/login');
  await page.waitForLoadState('networkidle');
  await expect(page.getByLabel('E-mail')).toBeVisible();
  await expect(page.getByLabel('Senha')).toBeVisible();
  await page.getByLabel('E-mail').fill(account.email);
  await page.getByLabel('Senha').fill(account.password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(
    page.getByRole('heading', { name: 'Você entrou com sucesso.' }),
  ).toBeVisible();
}

async function registerProvider(
  page: Page,
  account: ReturnType<typeof credentials>,
  professionalName: string,
) {
  await page.goto('/register');
  await page.getByLabel('Tipo de conta').selectOption('PROVIDER');
  await page.getByLabel('Nome completo').fill(account.fullName);
  await page.getByLabel('E-mail').fill(account.email);
  await page.getByLabel('Senha').fill(account.password);
  await page
    .getByLabel('Nome profissional ou comercial')
    .fill(professionalName);
  await page
    .getByLabel('Descrição dos serviços')
    .fill('Instalação e manutenção de redes.');
  await page.getByLabel('Tecnologia e informática').check();
  await page.getByLabel('Presencial').check();
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await page.getByRole('link', { name: 'Ir para login' }).click();
  await page.waitForURL('**/login');
  await page.waitForLoadState('networkidle');
  await expect(page.getByLabel('E-mail')).toBeVisible();
  await expect(page.getByLabel('Senha')).toBeVisible();
  await page.getByLabel('E-mail').fill(account.email);
  await page.getByLabel('Senha').fill(account.password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(
    page.getByRole('heading', { name: 'Você entrou com sucesso.' }),
  ).toBeVisible();
}

async function signOut(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible();
}

async function createRequest(page: Page, title: string) {
  await page.goto('/requests');
  await expect(page.getByLabel('Título')).toBeVisible();
  await page.getByLabel('Título').fill(title);
  await page
    .getByLabel('Descrição do serviço')
    .fill('Instalar quatro pontos de rede e testar a conectividade.');
  await page.getByLabel('Categoria').selectOption('TECHNOLOGY');
  await page.getByLabel('Modalidade').selectOption('IN_PERSON');
  await page.getByLabel('Cidade').fill('Campo Grande');
  await page.getByLabel('Estado').fill('MS');
  await page
    .getByLabel('Prazo desejado para execução')
    .fill(futureLocalDateTime(5));
  await page.getByRole('button', { name: 'Publicar solicitação' }).click();
  await expect(page.getByRole('status')).toContainText('Solicitação publicada');
}

test('cliente e prestador concluem contratação e as duas etapas simuladas do Staging', async ({
  page,
}) => {
  test.skip(
    !process.env.JUNTOS_SE_FAZ_API_TOKEN,
    'Requer o token real do Juntos Se Faz Staging configurado no ambiente E2E.',
  );

  test.setTimeout(180_000);

  const client = credentials('PagamentoCliente');
  const provider = credentials('PagamentoPrestador');
  const title = `Serviço com pagamento ${randomUUID().slice(0, 8)}`;
  const professionalName = 'Prestador E2E Pagamentos';

  await registerClient(page, client);
  await createRequest(page, title);
  await signOut(page);

  await registerProvider(page, provider, professionalName);
  await page.goto('/requests');
  const requestCard = page.locator('.request-card').filter({
    has: page.getByRole('heading', { name: title }),
  });
  await requestCard.getByRole('link', { name: 'Ver detalhes' }).click();
  await page.getByLabel('Valor total (R$)').fill('1255.01');
  await page
    .getByLabel('Descrição do serviço proposto')
    .fill('Instalação dos pontos, configuração e testes.');
  await page
    .getByLabel('Prazo estimado para conclusão')
    .fill(futureLocalDateTime(4));
  await page.getByRole('button', { name: 'Enviar proposta' }).click();
  await expect(page.getByRole('status')).toContainText('Proposta enviada');
  await signOut(page);

  await page.goto('/login');
  await page.getByLabel('E-mail').fill(client.email);
  await page.getByLabel('Senha').fill(client.password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.goto('/requests');
  const clientRequest = page.locator('.request-card').filter({
    has: page.getByRole('heading', { name: title }),
  });
  await clientRequest.getByRole('link', { name: 'Ver detalhes' }).click();
  const proposal = page.locator('.request-card').filter({
    has: page.getByRole('heading', { name: professionalName }),
  });
  await proposal.getByRole('button', { name: 'Aceitar proposta' }).click();
  await expect(page.getByRole('status')).toContainText(
    'A contratação foi criada',
  );

  await page.goto('/contracts');
  const contract = page.locator('.contract-card').filter({
    has: page.getByRole('heading', { name: title }),
  });
  await contract
    .getByRole('button', { name: 'Iniciar pagamento via PIX' })
    .click();
  await expect(page.getByRole('status')).toContainText(
    'Tentativa do sinal registrada',
  );
  await contract
    .getByRole('button', { name: 'Simular aprovação no Staging' })
    .click();
  await expect(page.getByRole('status')).toContainText(
    'Aprovação simulada do sinal registrada',
  );

  await signOut(page);
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(provider.email);
  await page.getByLabel('Senha').fill(provider.password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.goto('/contracts');
  const providerContract = page.locator('.contract-card').filter({
    has: page.getByRole('heading', { name: title }),
  });
  await providerContract
    .getByRole('button', { name: 'Marcar serviço como concluído' })
    .click();
  await expect(page.getByRole('status')).toContainText('Conclusão registrada');

  await signOut(page);
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(client.email);
  await page.getByLabel('Senha').fill(client.password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.goto('/contracts');
  const finalContract = page.locator('.contract-card').filter({
    has: page.getByRole('heading', { name: title }),
  });
  await finalContract
    .getByRole('button', { name: 'Iniciar pagamento via cartão' })
    .click();
  await expect(page.getByRole('status')).toContainText(
    'Tentativa do saldo registrada',
  );
  await finalContract
    .getByRole('button', { name: 'Simular aprovação no Staging' })
    .click();
  await expect(page.getByRole('status')).toContainText(
    'Aprovação simulada do saldo registrada',
  );
  await expect(finalContract.getByText('Quitado')).toBeVisible();
});
