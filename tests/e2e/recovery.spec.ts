import { test, expect } from "@playwright/test";
import { reset, login, control } from "./helpers";

test.beforeEach(async ({ page }) => reset(page));

test("descobre uma obra, escolhe a edição e completa a compra pelo catálogo", async ({
  page,
  isMobile,
}) => {
  await page
    .locator(".nft-grid")
    .getByRole("link", { name: "Ver Emerald Ape #042", exact: true })
    .click();
  await page
    .getByRole("group", { name: "Edição" })
    .getByRole("button", { name: "1/10", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: isMobile ? "Comprar NFT" : "COMPRAR",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("article", { name: "Emerald Ape #042, edição 1/10" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Conectar e finalizar", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("textbox", { name: "E-mail ou usuário" })
    .fill("admin");
  await dialog.getByLabel("Senha", { exact: true }).fill("admin");
  await dialog.getByRole("button", { name: /^Entrar/ }).click();
  await page
    .getByRole("button", { name: "Conectar carteira", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirmar compra", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Seu pedido foi confirmado",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator(".confirmed-item")).toHaveCount(5);
});

test("recupera rede indisponível e resultado vazio", async ({ page }) => {
  await control(page, { scenario: "empty" });
  await page.goto("/mercado");
  await expect(
    page.getByRole("heading", { name: "Nenhum NFT encontrado" }),
  ).toBeVisible();
  await control(page, { scenario: "offline" });
  await page.reload();
  await expect(
    page.getByRole("alert").filter({ hasText: "Sem conexão" }).first(),
  ).toBeVisible();
  await control(page, { scenario: "success" });
  await page.getByRole("button", { name: "Tentar novamente" }).first().click();
  await expect(page.locator(".nft-grid .nft-card")).toHaveCount(9);
});

test("cancela busca antiga e mantém a resposta da consulta mais recente", async ({
  page,
  isMobile,
}) => {
  await control(page, { scenario: "out-of-order" });
  const request = page.waitForRequest(
    (request) =>
      new URL(request.url()).pathname === "/api/nfts" &&
      new URL(request.url()).searchParams.get("q") === "S",
  );
  await page.goto("/mercado?q=S");
  await request;
  if (isMobile) {
    const input = page.getByRole("textbox", { name: "Explorar coleções" });
    await input.fill("Sage");
    await input.press("Enter");
  } else {
    await page.getByRole("button", { name: "Buscar NFTs" }).click();
    const dialog = page.getByRole("dialog");
    await dialog
      .getByRole("textbox", { name: "Buscar pelo nome" })
      .fill("Sage");
    await dialog.getByRole("button", { name: "Buscar", exact: true }).click();
  }
  await expect(page).toHaveURL(/q=Sage/);
  await expect(page.locator(".nft-grid .nft-card")).toHaveCount(4);
  await expect(page.locator(".nft-grid .nft-name")).toContainText([
    "Sage",
    "Sage",
    "Sage",
    "Sage",
  ]);
});

test("valida erros privados e de formulário sem perder a navegação", async ({
  page,
}) => {
  await login(page);
  await control(page, { scenario: "validation-error" });
  await page
    .locator(".profile-form")
    .getByRole("button", { name: "Salvar", exact: true })
    .click();
  await expect(
    page.locator('.profile-form [aria-invalid="true"]').first(),
  ).toBeVisible();
  await control(page, { scenario: "forbidden" });
  await page.goto("/favoritos");
  await expect(
    page.getByRole("alert").filter({ hasText: "permissão" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Configurações do perfil" }),
  ).toBeVisible();
  await control(page, { scenario: "success" });
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(
    page.getByRole("heading", { name: "Sua lista de interesse começa aqui." }),
  ).toBeVisible();
});

test("trata recusa e desconexão de carteira e expiração durante o checkout", async ({
  page,
}) => {
  await login(page, "admin", "admin", "/pagamento");
  await control(page, { scenario: "wallet-refused" });
  await page
    .getByRole("button", { name: "Conectar carteira", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("recusada");
  await expect(
    page.getByRole("button", { name: "Confirmar compra", exact: true }),
  ).toBeDisabled();
  await control(page, { scenario: "success" });
  await page
    .getByRole("button", { name: "Conectar carteira", exact: true })
    .click();
  await page.getByRole("button", { name: "Desconectar", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Confirmar compra", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Conectar carteira", exact: true })
    .click();
  await control(page, { scenario: "expired-session" });
  await page
    .getByRole("button", { name: "Confirmar compra", exact: true })
    .click();
  await expect(page).toHaveURL(/entrar.*redirect/);
  await login(page, "admin", "admin", "/carrinho");
  await expect(page.locator(".cart-items .cart-item")).toHaveCount(4);
});

test("mantém a seleção do menu do usuário ao voltar pelo menu mobile", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Interação específica da navegação mobile");
  await login(page, "admin", "admin", "/carteiras");
  const nav = page.getByRole("navigation", { name: "Navegação mobile" });
  await nav.getByRole("link", { name: "Início", exact: true }).click();
  await nav.getByRole("link", { name: "Meu perfil", exact: true }).click();
  await expect(page).toHaveURL(/\/carteiras$/);
  await expect(
    page.getByRole("navigation", { name: "Configurações do perfil" }),
  ).toBeVisible();
});
