import { test, expect } from "@playwright/test";
import { login, reset } from "./helpers";

for (const width of [390, 768, 1440]) {
  for (const [name, path] of [
    ["inicio", "/"],
    ["detalhe", "/nft/emerald-ape"],
    ["carrinho", "/carrinho"],
    ["pagamento", "/pagamento"],
  ]) {
    test(`${name} em ${width}px`, async ({ page }) => {
      await page.setViewportSize({
        width,
        height: width === 1440 ? 1080 : 844,
      });
      await reset(page);
      if (name === "pagamento") await login(page, "admin", "admin", path);
      else await page.goto(path);
      await expect(page.locator("#main-content")).toHaveAttribute(
        "data-connection",
        "connected",
      );
      await expect(page.locator(".skeleton").first()).toBeHidden();
      if (name === "inicio")
        await expect(page.locator(".nft-grid .nft-card")).toHaveCount(9);
      if (name === "detalhe")
        await expect(
          page.getByRole("heading", { name: "Emerald Ape #042", exact: true }),
        ).toBeVisible();
      if (name === "carrinho")
        await expect(page.locator(".cart-items .cart-item")).toHaveCount(4);
      if (name === "pagamento")
        await expect(
          page.getByRole("button", { name: "Conectar carteira", exact: true }),
        ).toBeVisible();
      await page.evaluate(async () => {
        await document.fonts.ready;
        const images = Array.from(document.images);
        for (const image of images) image.loading = "eager";
        await Promise.all(
          images.map((image) => image.decode().catch(() => {})),
        );
      });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      await expect(page).toHaveScreenshot(`${name}-${width}.png`, {
        fullPage: true,
        animations: "disabled",
        maxDiffPixelRatio: 0.005,
      });
    });
  }
}
