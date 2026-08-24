import { test, expect } from "@playwright/test";

// Smoke test base: la app responde y redirige a /login sin sesion.
// El flujo E2E completo (registro -> partida -> jugar) vive en
// feature/fe-e2e-playwright, contra el backend en Docker.
test("redirige a login sin sesion", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("heading", { name: "UNO" })).toBeVisible();
});
