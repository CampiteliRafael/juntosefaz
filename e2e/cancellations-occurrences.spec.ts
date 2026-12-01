import { randomUUID } from 'node:crypto';
import { expect, test, type Browser, type Page } from '@playwright/test';

const PASSWORD = 'E2e!SecurePassword2026';

function account(prefix: string) {
  return {
    fullName: `Pessoa ${prefix} E2E`,
    email: `e2e-${prefix.toLowerCase()}-${randomUUID()}@juntosefaz.test`,
    password: PASSWORD,
  };
}

function futureDate(daysAhead: number) {
  const date = new Date(Date.now() + daysAhead * 24 * 60 * 60_000);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

async function register(
  page: Page,
  user: ReturnType<typeof account>,
  role: 'CLIENT' | 'PROVIDER',
) {
  await page.goto('/register');
  await page.getByLabel('Tipo de conta').selectOption(role);
  await page.getByLabel('Nome completo').fill(user.fullName);
  await page.getByLabel('E-mail').fill(user.email);
  await page.getByLabel('Senha').fill(user.password);
  if (role === 'PROVIDER') {
    await page.getByLabel('Nome profissional ou comercial').fill(user.fullName);
    await page
      .getByLabel('Descrição dos serviços')
      .fill('Instalação e manutenção de redes.');
    await page.getByLabel('Tecnologia e informática').check();
    await page.getByLabel('Presencial').check();
  }
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByRole('status')).toContainText('Cadastro concluído');
  await page.getByRole('link', { name: 'Ir para login' }).click();
  await page.waitForURL('**/login');
  await page.getByLabel('E-mail').fill(user.email);
  await page.getByLabel('Senha').fill(user.password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL('**/requests');
}

async function createRequest(page: Page, title: string) {
  await page.goto('/requests');
  await page.getByLabel('Título').fill(title);
  await page
    .getByLabel('Descrição do serviço')
    .fill('Instalar quatro pontos de rede e testar a conectividade.');
  await page.getByLabel('Categoria').selectOption('TECHNOLOGY');
  await page.getByLabel('Modalidade').selectOption('IN_PERSON');
  await page.getByLabel('Cidade').fill('Campo Grande');
  await page.getByLabel('Estado').fill('MS');
  await page.getByLabel('Prazo desejado para execução').fill(futureDate(5));
  await page.getByRole('button', { name: 'Publicar solicitação' }).click();
  await expect(page.getByRole('status')).toContainText('Solicitação publicada');
}

async function submitProposal(page: Page, title: string, professionalName: string) {
  await page.goto('/requests');
  const request = page.locator('.request-card').filter({
    has: page.getByRole('heading', { name: title }),
  });
  await request.getByRole('link', { name: 'Ver detalhes' }).click();
  await page.getByLabel('Valor total (R$)').fill('1255.01');
  await page
    .getByLabel('Descrição do serviço proposto')
    .fill('Instalação dos pontos, configuração e testes.');
  await page.getByLabel('Prazo estimado para conclusão').fill(futureDate(4));
  await page.getByRole('button', { name: 'Enviar proposta' }).click();
  await expect(page.getByRole('status')).toContainText('Proposta enviada');
  void professionalName;
}

async function acceptProposal(page: Page, title: string, professionalName: string) {
  await page.goto('/requests');
  const request = page.locator('.request-card').filter({
    has: page.getByRole('heading', { name: title }),
  });
  await request.getByRole('link', { name: 'Ver detalhes' }).click();
  const proposal = page.locator('.request-card').filter({
    has: page.getByRole('heading', { name: professionalName }),
  });
  await proposal.getByRole('button', { name: 'Aceitar proposta' }).click();
  await expect(page.getByRole('status')).toContainText('A contratação foi criada');
}

test('partes abrem ocorrência, trocam manifestação e registram desistência com reembolso Staging', async ({
  page,
  browser,
}) => {
  test.skip(
    !process.env.JUNTOS_SE_FAZ_API_TOKEN,
    'Requer o token real do Juntos e Faz Staging configurado no ambiente E2E.',
  );
  test.setTimeout(180_000);

  const baseURL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3000';
  const client = account('OcorrenciaCliente');
  const provider = account('OcorrenciaPrestador');
  const title = `Contratação cancelamento ocorrência ${randomUUID().slice(0, 8)}`;
  const professionalName = 'Prestador E2E Ocorrências';

  await register(page, client, 'CLIENT');
  await createRequest(page, title);

  const providerContext = await browser.newContext({ baseURL });
  const providerPage = await providerContext.newPage();
  await register(providerPage, provider, 'PROVIDER');
  await submitProposal(providerPage, title, professionalName);
  await acceptProposal(page, title, provider.fullName);

  await page.goto('/contracts');
  const clientContract = page.locator('.contract-card').filter({
    has: page.getByRole('heading', { name: title }),
  });
  await clientContract
    .getByRole('button', { name: 'Iniciar pagamento via PIX' })
    .click();
  await expect(page.getByRole('status')).toContainText(
    'Tentativa do sinal registrada',
  );
  await clientContract
    .getByRole('button', { name: 'Simular aprovação no Staging' })
    .click();
  await expect(page.getByRole('status')).toContainText(
    'Aprovação simulada do sinal registrada',
  );

  const contractId = await page.evaluate(async (expectedTitle) => {
    const response = await fetch('/api/contracts/mine');
    const contracts = (await response.json()) as Array<{
      id: string;
      serviceRequest: { title: string };
    }>;
    return contracts.find(
      (contract) => contract.serviceRequest.title === expectedTitle,
    )?.id;
  }, title);
  expect(contractId).toBeTruthy();

  await page.goto('/contracts');
  const activeContract = page.locator('.contract-card').filter({
    has: page.getByRole('heading', { name: title }),
  });
  await activeContract
    .getByLabel('Motivo', { exact: true })
    .last()
    .fill('Prazo de execução descumprido');
  await activeContract
    .getByLabel('Descrição', { exact: true })
    .fill('A parte precisa esclarecer o atraso e apresentar evidências.');
  await activeContract
    .getByRole('button', { name: 'Registrar ocorrência' })
    .click();
  await expect(page.getByRole('status')).toContainText('Ocorrência aberta');

  const occurrenceId = await page.evaluate(async (expectedContractId) => {
    const response = await fetch('/api/occurrences/mine');
    const occurrences = (await response.json()) as Array<{
      id: string;
      contractId: string;
    }>;
    return occurrences.find(
      (occurrence) => occurrence.contractId === expectedContractId,
    )?.id;
  }, contractId);
  expect(occurrenceId).toBeTruthy();

  await providerPage.goto('/occurrences');
  await expect(
    providerPage.getByRole('heading', { name: 'Ocorrências' }),
  ).toBeVisible();
  await expect(
    providerPage.getByRole('heading', {
      name: 'Prazo de execução descumprido',
    }),
  ).toBeVisible();
  await providerPage
    .locator(`#message-${occurrenceId}`)
    .fill('Reconheço o atraso e apresento o plano de regularização.');
  await providerPage
    .getByRole('button', { name: 'Enviar mensagem' })
    .click();
  await expect(providerPage.getByRole('status')).toContainText(
    'Manifestação registrada',
  );

  await providerPage.goto('/contracts');
  const providerContract = providerPage.locator('.contract-card').filter({
    has: providerPage.getByRole('heading', { name: title }),
  });
  await providerContract
    .locator('textarea[id^="cancellation-reason-"]')
    .fill('Não conseguirei concluir a contratação.');
  await providerContract
    .getByRole('button', { name: 'Desistir da contratação' })
    .click();
  await expect(providerPage.getByRole('status')).toContainText(
    'Cancelamento do prestador registrado',
  );

  await page.goto('/contracts');
  const cancelledContract = page.locator('.contract-card').filter({
    has: page.getByRole('heading', { name: title }),
  });
  await expect(cancelledContract).toContainText('Desistência do prestador');
  await expect(cancelledContract).toContainText('PENDING');
  await expect(cancelledContract).toContainText(
    'Staging simulado; não representa devolução financeira real.',
  );

  await providerContext.close();
});
