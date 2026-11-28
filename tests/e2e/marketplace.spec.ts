import { test, expect } from "@playwright/test";
import { reset } from "./helpers";
test.beforeEach(async ({ page }) => reset(page));
test("carrega o catálogo e abre um NFT diretamente", async ({
  page,
  isMobile,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await expect(
    page.getByRole("region", { name: "Catálogo de NFTs" }).locator(".nft-card"),
  ).toHaveCount(9);
  await page.goto("/nft/emerald-ape");
  await expect(
    page.getByRole("heading", { name: "Emerald Ape #042", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: isMobile ? "Comprar NFT" : "COMPRAR",
      exact: true,
    }),
  ).toHaveCount(1);
  expect(errors).toEqual([]);
});
