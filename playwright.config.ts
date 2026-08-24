import { defineConfig } from "@playwright/test";

/**
 * E2E (PLAN-FRONTEND §11): se corre contra el backend real en Docker
 * (docker compose up) con el dev server en :5173. Ver feature/fe-e2e-playwright.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:5173",
    reuseExistingServer: true,
  },
});
