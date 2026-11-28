import { test, expect } from "@playwright/test";
import { reset, login, checkout } from "./helpers";

test.beforeEach(async ({ page }) => reset(page));

test("o menos reduz até zero e remove a edição do carrinho", async ({
  page,
  isMobile,
}) => {
  if (!isMobile) {
    await page.getByRole("button", { name: /Carrinho,/ }).click();
    const dialog = page.getByRole("dialog", { name: "Seu carrinho" });
    const row = dialog
      .locator(".cart-preview-item")
      .filter({ hasText: "Violet Nomad #314" });
    await expect(
      row.getByRole("button", { name: "Aumentar quantidade" }),
    ).toBeDisabled();
    await expect(
      row.getByRole("button", { name: "Diminuir quantidade" }),
    ).toBeEnabled();
    await row.getByRole("button", { name: "Diminuir quantidade" }).click();
    await expect(row).toHaveCount(0);
    await page.keyboard.press("Escape");
  }
  await page.goto("/carrinho");
  const row = page.getByRole("article", {
    name: "Emerald Ape #042, edição 1/50",
  });
  await row.getByRole("button", { name: "Diminuir quantidade" }).click();
  await expect(row).toHaveCount(0);
  await page.reload();
  await expect(row).toHaveCount(0);
});

test("realça somente a seção atual no perfil e no menu principal", async ({
  page,
  isMobile,
}) => {
  await login(page);
  const account = page.getByRole("navigation", {
    name: "Configurações do perfil",
  });
  for (const [path, label] of [
    ["/perfil/colecao", "Minha coleção"],
    ["/perfil/atividade", "Atividade"],
    ["/perfil/ofertas", "Ofertas"],
    ["/perfil/arquivos", "Arquivos baixados"],
    ["/perfil/suporte", "Suporte"],
    ["/carteiras", "Carteiras"],
    ["/favoritos", "Lista de interesse"],
    ["/perfil", "Dados do perfil"],
  ]) {
    await account.getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(path.replaceAll("/", "\\/") + "$"));
    await expect(account.locator("a.active")).toHaveCount(1);
    await expect(
      account.getByRole("link", { name: label, exact: true }),
    ).toHaveClass(/active/);
    if (isMobile)
      await expect(
        page
          .getByRole("navigation", { name: "Navegação mobile" })
          .locator("a.active"),
      ).toHaveCount(1);
  }
  if (!isMobile) {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Navegação principal" });
    await expect(nav.locator("a.active")).toHaveCount(1);
    await nav.getByRole("link", { name: "Aprenda", exact: true }).click();
    await expect(nav.locator("a.active")).toHaveCount(1);
    await expect(
      nav.getByRole("link", { name: "Aprenda", exact: true }),
    ).toHaveClass(/active/);
  }
});

test("alterna os três destaques em loop e permite escolha pelos pontos", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  await expect(page.locator(".nft-grid .nft-card")).toHaveCount(9);
  const hero = page.getByRole("region", { name: "Bem-vindo à Kurio" });
  const image = hero.locator(".hero-main-image");
  await expect(image).toHaveAttribute("src", "/images/emerald-ape.webp");
  await page.clock.fastForward(6100);
  await expect(image).toHaveAttribute("src", "/images/sage-nomad.webp");
  await page.clock.fastForward(6100);
  await expect(image).toHaveAttribute("src", "/images/ivory-baron.webp");
  await page.clock.fastForward(6100);
  await expect(image).toHaveAttribute("src", "/images/emerald-ape.webp");
  await hero.getByRole("button", { name: "Ver destaque 3" }).click();
  await expect(image).toHaveAttribute("src", "/images/ivory-baron.webp");
  await expect(hero.getByRole("button", { pressed: true })).toHaveCount(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.fastForward(6100);
  await expect(image).toHaveAttribute("src", "/images/ivory-baron.webp");
});

test("mantém o recibo confirmado dentro de uma tela e os itens acessíveis", async ({
  page,
  isMobile,
}) => {
  if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
  await checkout(page);
  await page
    .getByRole("button", { name: "Confirmar compra", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Seu pedido foi confirmado",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator(".toast")).not.toHaveClass(/toast-visible/);
  const bounds = await page.locator(".confirmation-card").boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.y).toBeGreaterThanOrEqual(0);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(
    page.viewportSize()!.height,
  );
  await expect(
    page.getByRole("link", { name: "Ver minha coleção", exact: true }),
  ).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `reports/test-results/recibo-${isMobile ? "mobile" : "desktop"}.png`,
    fullPage: true,
  });
});
