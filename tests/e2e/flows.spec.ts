import { test, expect } from "@playwright/test";
import { checkout, control, event, login, ready, reset } from "./helpers";

test.beforeEach(async ({ page }) => reset(page));

test("mantém busca, filtros, ordenação e paginação na URL e no histórico", async ({
  page,
  isMobile,
}) => {
  await page.goto("/mercado?pagina=2&ordem=low");
  await expect(
    page.getByRole("button", { name: "2", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  if (isMobile) {
    await page.getByRole("button", { name: "Abrir filtros" }).click();
    const dialog = page.getByRole("dialog", { name: "Filtrar NFTs" });
    await dialog.getByRole("button", { name: /Arte digital/ }).click();
    await dialog.getByRole("button", { name: /Ethereum/ }).click();
    await dialog
      .getByRole("combobox", { name: "Ordenar NFTs no mobile" })
      .selectOption("high");
    await dialog.getByRole("button", { name: "Aplicar", exact: true }).click();
  } else {
    const sidebar = page.locator(".market-sidebar");
    await sidebar.getByRole("button", { name: /Arte digital/ }).click();
    await sidebar.getByRole("button", { name: /Ethereum/ }).click();
    await page
      .getByRole("combobox", { name: "Ordenar NFTs", exact: true })
      .selectOption("high");
  }
  await expect(page).toHaveURL(/categoria=Arte\+digital/);
  await expect(page).toHaveURL(/rede=Ethereum/);
  await expect(page).toHaveURL(/ordem=high/);
  expect(new URL(page.url()).searchParams.has("pagina")).toBe(false);
  await expect(page.locator(".nft-grid .nft-card")).toHaveCount(8);
  const saved = page.url();
  await page.reload();
  await expect(page.locator(".nft-grid .nft-card")).toHaveCount(8);
  expect(page.url()).toBe(saved);
  await page.goto("/mercado?pagina=3");
  await page.goBack();
  await expect(page).toHaveURL(saved);
  await expect(page.locator(".nft-grid .nft-card")).toHaveCount(8);
  if (isMobile) {
    await page.getByRole("textbox", { name: "Explorar coleções" }).fill("Sage");
    await page
      .getByRole("textbox", { name: "Explorar coleções" })
      .press("Enter");
  } else {
    await page.getByRole("button", { name: "Buscar NFTs" }).click();
    const dialog = page.getByRole("dialog");
    await dialog
      .getByRole("textbox", { name: "Buscar pelo nome" })
      .fill("Sage");
    await dialog.getByRole("button", { name: "Buscar", exact: true }).click();
  }
  await expect(page.locator(".nft-grid .nft-card")).toHaveCount(4);
  await expect(page).toHaveURL(/q=Sage/);
  await expect(page).toHaveURL(/rede=Ethereum/);
});

test("trata NFT inexistente e edição esgotada", async ({ page }) => {
  await page.goto("/nft/inexistente");
  await expect(
    page.getByRole("heading", { name: "Essa página saiu da coleção." }),
  ).toBeVisible();
  await page.goto("/nft/neon-vessel");
  await expect(
    page.getByRole("button", { name: "1/1", exact: true }),
  ).toBeDisabled();
});

test("protege rotas privadas, valida login e retoma o checkout após refresh", async ({
  page,
}) => {
  await page.goto("/pagamento");
  await expect(page).toHaveURL(/entrar.*redirect/);
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("textbox", { name: "E-mail ou usuário" })
    .fill("admin");
  await dialog.getByLabel("Senha", { exact: true }).fill("errada");
  await dialog.getByRole("button", { name: /^Entrar/ }).click();
  await expect(dialog.getByRole("alert")).toContainText(
    "Usuário ou senha incorretos",
  );
  await dialog.getByLabel("Senha", { exact: true }).fill("admin");
  await dialog.getByRole("button", { name: /^Entrar/ }).click();
  await expect(page).toHaveURL(/\/pagamento$/);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Conectar carteira", exact: true }),
  ).toBeVisible();
  await event(page, { type: "session.expired" });
  await page.reload();
  await expect(page).toHaveURL(/entrar.*redirect/);
});

test("cria conta, trata conflito e limpa a sessão ao sair", async ({
  page,
}) => {
  await page.goto("/cadastro");
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Nome de usuário" }).fill("admin");
  await dialog
    .getByRole("textbox", { name: "E-mail", exact: true })
    .fill("admin@kurio.test");
  await dialog.getByLabel("Senha", { exact: true }).fill("Senha123");
  await dialog.getByLabel("Confirmar senha", { exact: true }).fill("Senha123");
  await dialog.getByRole("button", { name: /Criar/ }).click();
  await expect(dialog.getByRole("alert")).toContainText("já está cadastrado");
  await dialog
    .getByRole("textbox", { name: "Nome de usuário" })
    .fill("carolina");
  await dialog
    .getByRole("textbox", { name: "E-mail", exact: true })
    .fill("carolina@example.com");
  await dialog.getByRole("button", { name: /Criar/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/perfil");
  await page
    .getByRole("navigation", { name: "Configurações do perfil" })
    .getByRole("button", { name: "Sair", exact: true })
    .click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/perfil");
  await expect(page).toHaveURL(/entrar/);
});

test("desfaz favorito otimista quando a API falha e permite tentar novamente", async ({
  page,
  isMobile,
}) => {
  await login(page, "admin", "admin", "/mercado");
  await control(page, { scenario: "favorite-error" });
  const card = page.locator(".nft-card").first();
  const favorite = isMobile
    ? card.getByRole("button", { name: /Emerald Ape.*favoritos/ })
    : card.getByRole("button", { name: /Favoritar/ });
  if (!isMobile) await card.hover();
  await favorite.click();
  await expect(page.getByRole("status")).toContainText(
    "Sua lista foi restaurada",
  );
  await expect(favorite).toHaveAttribute("aria-pressed", "false");
  const saved = page.waitForResponse(
    (response) =>
      response.request().method() === "PUT" &&
      response.url().includes("/api/favorites/") &&
      response.status() === 204,
  );
  await favorite.click();
  await expect(favorite).toHaveAttribute("aria-pressed", "true");
  await saved;
  await page.goto("/favoritos");
  await expect(page.locator(".favorites-grid .nft-card")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".favorites-grid .nft-card")).toHaveCount(1);
  await page
    .getByRole("navigation", { name: "Configurações do perfil" })
    .getByRole("button", { name: "Sair", exact: true })
    .click();
  await login(page, "nova", "Kurio2026!", "/favoritos");
  await expect(
    page.getByRole("heading", { name: "Sua lista de interesse começa aqui." }),
  ).toBeVisible();
});

test("edita carrinho, aplica e remove cupom e preserva itens ao autenticar", async ({
  page,
}) => {
  await page.goto("/carrinho");
  const item = page.getByRole("article", {
    name: "Emerald Ape #042, edição 1/50",
  });
  await item.getByRole("button", { name: "Aumentar quantidade" }).click();
  await expect(item.locator(".quantity-control > span")).toHaveText("2");
  await page.reload();
  await expect(
    page
      .getByRole("article", { name: "Emerald Ape #042, edição 1/50" })
      .locator(".quantity-control > span"),
  ).toHaveText("2");
  await page
    .getByRole("textbox", { name: "Código promocional" })
    .fill("INVALIDO");
  await page.getByRole("button", { name: "Aplicar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("inválido");
  await page
    .getByRole("textbox", { name: "Código promocional" })
    .fill("EXPIRADO");
  await page.getByRole("button", { name: "Aplicar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("expirou");
  await page
    .getByRole("textbox", { name: "Código promocional" })
    .fill("KURIO10");
  await page.getByRole("button", { name: "Aplicar", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Remover cupom" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Remover cupom" }).click();
  await expect(
    page.getByRole("textbox", { name: "Código promocional" }),
  ).toHaveValue("");
  await login(page, "admin", "admin", "/carrinho");
  await expect(
    page
      .getByRole("article", { name: "Emerald Ape #042, edição 1/50" })
      .locator(".quantity-control > span"),
  ).toHaveText("2");
  await page
    .getByRole("article", { name: "Golden Beat #207, edição 1/50" })
    .getByRole("button", { name: "Remover Golden Beat #207 do carrinho" })
    .click();
  await expect(page.locator(".cart-items .cart-item")).toHaveCount(3);
  await page.reload();
  await expect(page.locator(".cart-items .cart-item")).toHaveCount(3);
});

test("confirma uma compra uma única vez e adiciona as obras à coleção", async ({
  page,
}) => {
  await checkout(page);
  let sends = 0;
  page.on("request", (request) => {
    if (
      request.method() === "POST" &&
      new URL(request.url()).pathname === "/api/orders"
    )
      sends++;
  });
  await page.locator(".checkout-layout").evaluate((form) => {
    (form as HTMLFormElement).requestSubmit();
    (form as HTMLFormElement).requestSubmit();
  });
  await expect(
    page.getByRole("heading", {
      name: "Seu pedido foi confirmado",
      exact: true,
    }),
  ).toBeVisible();
  expect(sends).toBe(1);
  await page
    .getByRole("link", { name: "Ver minha coleção", exact: true })
    .click();
  await expect(page.locator(".owned-work-card")).toHaveCount(4);
  await page.goto("/carrinho");
  await expect(
    page.getByRole("heading", {
      name: "Seu carrinho está esperando por arte.",
    }),
  ).toBeVisible();
});

test("preserva o carrinho quando o pagamento é recusado", async ({ page }) => {
  await control(page, { scenario: "payment-refused" });
  await checkout(page);
  await page
    .getByRole("button", { name: "Confirmar compra", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Pagamento recusado", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Voltar ao carrinho", exact: true })
    .click();
  await expect(page.locator(".cart-items .cart-item")).toHaveCount(4);
});

test("recupera a mesma compra depois de timeout", async ({ page }) => {
  await control(page, { scenario: "order-timeout" });
  await checkout(page);
  await page
    .getByRole("button", { name: "Confirmar compra", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Recuperar pedido", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Recuperar pedido", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Seu pedido foi confirmado",
      exact: true,
    }),
  ).toBeVisible();
  await page.goto("/perfil/atividade");
  await expect(page.locator(".activity-list > a")).toHaveCount(1);
});

test("salva perfil, avatar, senha e carteira com validação", async ({
  page,
}) => {
  await login(page);
  const form = page.locator(".profile-form");
  await form.getByLabel("Nome de exibição").fill("Admin Colecionador");
  await form
    .getByLabel("Selecionar avatar")
    .setInputFiles("public/images/emerald-ape.webp");
  await form.getByLabel("Senha atual", { exact: true }).fill("admin");
  await form.getByLabel("Nova senha", { exact: true }).fill("NovaSenha123");
  await form
    .getByLabel("Confirmar nova senha", { exact: true })
    .fill("NovaSenha123");
  await form.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Perfil salvo");
  await page.reload();
  await expect(page.getByLabel("Nome de exibição")).toHaveValue(
    "Admin Colecionador",
  );
  await expect(page.getByAltText("Seu avatar")).toBeVisible();
  await page.goto("/carteiras");
  const wallet = page.locator(".wallet-form");
  await wallet.getByLabel("Endereço da carteira").fill("invalido");
  await wallet.getByRole("button", { name: "Salvar carteira" }).click();
  await expect(wallet.getByLabel("Endereço da carteira")).toBeFocused();
  await wallet
    .getByLabel("Endereço da carteira")
    .fill("0x2222222222222222222222222222222222222222");
  await wallet.getByRole("button", { name: "Salvar carteira" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Carteira principal salva",
  );
  await page.reload();
  await expect(page.getByLabel("Endereço da carteira")).toHaveValue(
    "0x2222222222222222222222222222222222222222",
  );
  await page
    .locator(".secondary-heading")
    .getByRole("button", { name: "Adicionar", exact: true })
    .click();
  const reserve = page.locator(".secondary-wallet-form");
  await reserve.getByLabel("Apelido da carteira").fill("Reserva");
  await reserve.getByLabel(/^Rede/).selectOption("Polygon");
  await reserve.getByLabel("Tipo de carteira").selectOption("Coinbase Wallet");
  await reserve
    .getByLabel("Endereço da carteira")
    .fill("0x3333333333333333333333333333333333333333");
  await reserve
    .getByRole("button", { name: "Salvar secundária", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "Carteira secundária salva",
  );
  await page.reload();
  await expect(
    page.getByText("Reserva · 0x3333333333333333333333333333333333333333", {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Configurações do perfil" })
    .getByRole("button", { name: "Sair", exact: true })
    .click();
  await login(page, "admin", "NovaSenha123");
});

test("recebe preço e disponibilidade pelo Socket.IO e exige nova confirmação", async ({
  page,
}) => {
  await checkout(page);
  await expect(page.locator("#main-content")).toHaveAttribute(
    "data-connection",
    "connected",
  );
  await event(page, {
    type: "nft.updated",
    id: "emerald-ape",
    price: "1.49",
    duplicate: true,
    stale: true,
  });
  await expect(
    page.getByRole("button", { name: "Aceitar novos valores" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirmar compra", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Aceitar novos valores" }).click();
  await expect(
    page.getByRole("button", { name: "Confirmar compra", exact: true }),
  ).toBeEnabled();
  await event(page, {
    type: "nft.updated",
    id: "emerald-ape",
    available: 0,
    duplicate: true,
  });
  await expect(
    page.getByRole("alert").filter({ hasText: "apenas 0" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirmar compra", exact: true }),
  ).toBeDisabled();
});

test("reconecta e recupera pedido pendente sem regredir com evento antigo", async ({
  page,
}) => {
  await control(page, { paymentDelay: 7000 });
  await checkout(page);
  await page
    .getByRole("button", { name: "Confirmar compra", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Pedido em processamento", exact: true }),
  ).toBeVisible();
  const id = new URL(page.url()).pathname.split("/").at(-1)!;
  await control(page, { connected: false });
  await expect(page.locator("#main-content")).toHaveAttribute(
    "data-connection",
    "disconnected",
  );
  await page.reload();
  await ready(page);
  await control(page, { connected: true });
  await expect(page.locator("#main-content")).toHaveAttribute(
    "data-connection",
    "connected",
  );
  await expect(
    page.getByRole("heading", {
      name: "Seu pedido foi confirmado",
      exact: true,
    }),
  ).toBeVisible();
  await event(page, {
    type: "order.updated",
    id,
    duplicate: true,
    stale: true,
  });
  await expect(
    page.getByRole("heading", {
      name: "Seu pedido foi confirmado",
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "Seu pedido foi confirmado",
      exact: true,
    }),
  ).toBeVisible();
});

test("mostra skeleton, erro de rede e recupera pela interface", async ({
  page,
}) => {
  await control(page, { scenario: "slow" });
  await page.goto("/mercado?q=Sage");
  await expect(
    page.getByRole("status", { name: "Carregando NFTs" }),
  ).toBeVisible();
  await expect(page.locator(".nft-card")).toHaveCount(4);
  await control(page, { scenario: "server-error" });
  await page.reload();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Não foi possível carregar" })
      .first(),
  ).toBeVisible();
  await control(page, { scenario: "success" });
  await page.getByRole("button", { name: "Tentar novamente" }).first().click();
  await expect(page.locator(".nft-card")).toHaveCount(4);
});

test("mantém foco no modal e navegação utilizável por teclado", async ({
  page,
  isMobile,
}) => {
  if (isMobile) {
    await page
      .getByRole("navigation", { name: "Navegação mobile" })
      .getByRole("link", { name: "Carrinho", exact: true })
      .click();
    await expect(
      page.getByRole("navigation", { name: "Navegação mobile" }),
    ).toBeVisible();
    return;
  }
  const cart = page.getByRole("button", { name: /Carrinho,/ });
  await cart.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Seu carrinho" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Tab");
  expect(
    await dialog.evaluate((element) =>
      element.contains(document.activeElement),
    ),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(cart).toBeFocused();
});
