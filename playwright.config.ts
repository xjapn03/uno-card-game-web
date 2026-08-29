import { defineConfig } from "@playwright/test";

/**
 * E2E (PLAN-FRONTEND §11): flujo real contra el backend en localhost:3000.
 *
 * Los dos webServers se levantan automaticamente (o se reutilizan si ya
 * estan corriendo):
 *  - backend: UNO-capstone (npm run dev; DB_SEED=true recrea y siembra la BD).
 *  - frontend: este repo (npm run dev, http://localhost:5173).
 *
 * Un solo worker: la partida usa sockets en tiempo real y la BD se comparte.
 */
export default defineConfig({
  testDir: "./e2e",
  // Limpieza post-corrida: borra de la BD los usuarios que creo la suite
  // (ver e2e/global-teardown.ts y e2e/tracked-users.ts) para que el
  // leaderboard no se contamine con victorias fantasma de 0 pts.
  globalTeardown: "./e2e/global-teardown.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: {
    timeout: 15_000,
  },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
  },
  webServer: [
    {
      command: 'npm run dev --prefix "../UNO-capstone"',
      url: "http://localhost:3000/health",
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: "npm run dev",
      url: "http://localhost:5173",
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
});
