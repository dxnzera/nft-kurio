import { expect, type Page } from "@playwright/test";
import type { Scenario } from "../../src/api/contracts";
export async function ready(page: Page) {
  await expect(page.locator("html")).toHaveAttribute("data-mocks", "ready");
}
export async function control(page: Page, body: Record<string, unknown>) {
  return page.evaluate(async (input) => {
    const response = await fetch("/api/__mock/control", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    return response.json();
  }, body);
}
export async function reset(page: Page, scenario: Scenario = "success") {
  await page.goto("/");
  await ready(page);
  await page.evaluate(async (name) => {
    await fetch("/api/__mock/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenario: name }),
    });
    for (const key of Object.keys(localStorage))
      if (key !== "kurio.mock.database.v1") localStorage.removeItem(key);
  }, scenario);
  await page.reload();
  await ready(page);
}
export async function login(
  page: Page,
  identifier = "admin",
  password = "admin",
  redirect = "/perfil",
) {
  await page.goto(`/entrar?redirect=${encodeURIComponent(redirect)}`);
  await ready(page);
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("textbox", { name: "E-mail ou usuário" })
    .fill(identifier);
  await dialog.getByLabel("Senha", { exact: true }).fill(password);
  await dialog.getByRole("button", { name: /^Entrar/ }).click();
  await expect(page).toHaveURL(
    new RegExp(redirect.split("?")[0].replaceAll("/", "\\/") + "(?:\\?|$)"),
  );
}
export async function event(page: Page, input: Record<string, unknown>) {
  await page.evaluate(async (body) => {
    await fetch("/api/__mock/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }, input);
}
export async function checkout(page: Page) {
  await login(page, "admin", "admin", "/pagamento");
  await expect(
    page.getByRole("button", { name: "Conectar carteira", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Conectar carteira", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Confirmar compra", exact: true }),
  ).toBeEnabled();
}
