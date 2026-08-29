import { expect, type Page } from "@playwright/test";

/** Nombre de usuario/email unico por corrida (evita choques con el seed). */
export const uniqueName = (base: string) =>
  `${base}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Registra un usuario (auto-login) y espera el lobby. */
export async function registerUser(
  page: Page,
  username: string,
  email: string,
  password: string
) {
  await page.goto("/register");
  await page.getByLabel("Usuario").fill(username);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contrasena").fill(password);
  await page.getByRole("button", { name: "Registrarme" }).click();
  await expect(page.getByRole("heading", { name: "Sala de partidas" })).toBeVisible();
}

/** Crea una partida y devuelve el gameId. */
export async function createGame(page: Page, title: string, maxPlayers = 2): Promise<string> {
  await page.getByRole("button", { name: "Crear partida" }).click();
  await page.getByLabel("Titulo de la partida").fill(title);
  await page.getByLabel("Maximo de jugadores").fill(String(maxPlayers));
  await page.getByRole("button", { name: "Crear partida" }).click();
  await expect(page).toHaveURL(/\/games\/\d+/);
  const match = page.url().match(/\/games\/(\d+)/);
  if (!match) throw new Error("No se pudo obtener el gameId");
  return match[1];
}

/** Se une a la partida por su titulo desde el lobby. */
export async function joinGame(page: Page, title: string, gameId: string) {
  const row = page.getByRole("listitem").filter({ hasText: title });
  await row.getByRole("button", { name: "Unirse" }).click();
  await expect(page).toHaveURL(new RegExp(`/games/${gameId}$`));
}

/** Se marca listo en la sala. H35: el estado listo muestra "Cancelar listo". */
export async function markReady(page: Page) {
  await page.getByRole("button", { name: "Marcarme listo" }).click();
  await expect(page.getByRole("button", { name: "Cancelar listo" })).toBeVisible();
}

/** H35: desmarca el "listo" (toggle) y vuelve a "Marcarme listo". */
export async function cancelReady(page: Page) {
  await page.getByRole("button", { name: "Cancelar listo" }).click();
  await expect(page.getByRole("button", { name: "Marcarme listo" })).toBeVisible();
}

/** Inicia la partida (creador, cuando todos estan listos). */
export async function startGame(page: Page) {
  const button = page.getByRole("button", { name: "Iniciar partida" });
  await expect(button).toBeEnabled();
  await button.click();
  await expect(page.getByRole("button", { name: "Repartir cartas" })).toBeVisible();
}

/** Reparte cartas y navega a la mesa. */
export async function dealCards(page: Page, gameId: string) {
  await page.getByRole("button", { name: "Repartir cartas" }).click();
  await expect(page).toHaveURL(new RegExp(`/games/${gameId}/table`));
}

const parseCard = (testId: string): { color: string; value: string } => {
  const [color, value] = testId.replace("card-", "").split("-");
  return { color, value };
};

/**
 * Juega la primera carta jugable de la mano (o roba si no hay ninguna).
 * Devuelve "played" o "drawn". Maneja comodines (abre el selector de color).
 */
export async function playFirstPlayableCard(page: Page): Promise<"played" | "drawn"> {
  const handCards = page.locator('[data-testid="player-hand"] [data-testid^="card-"]');
  await expect(handCards.first()).toBeVisible();

  const topTestId = await page
    .locator('[data-testid="discard-pile"] [data-testid^="card-"]')
    .getAttribute("data-testid");
  const topCard = parseCard(topTestId ?? "");

  const testIds = await handCards.evaluateAll((els) =>
    els.map((e) => e.getAttribute("data-testid") ?? "")
  );

  const playable =
    testIds.find((id) => {
      const c = parseCard(id);
      return c.color !== "wild" && (c.color === topCard.color || c.value === topCard.value);
    }) ?? testIds.find((id) => parseCard(id).color === "wild");

  if (!playable) {
    await page.getByTestId("deck-back").click();
    return "drawn";
  }

  const card = parseCard(playable);
  await page.getByTestId(playable).first().click();
  if (card.color === "wild") {
    await page.getByTestId("color-yellow").click();
  } else {
    await page.getByRole("button", { name: "Jugar" }).click();
  }
  return "played";
}

/** Lee el nombre del jugador en turno desde el indicador ("Turno de X"). */
export async function currentPlayerName(page: Page): Promise<string> {
  const indicator = page.getByTestId("turn-indicator");
  await expect(indicator).toContainText("Turno de ");
  const text = await indicator.innerText();
  const match = text.match(/Turno de (.+)/);
  if (!match) throw new Error(`No se pudo leer el jugador en turno de "${text}"`);
  return match[1];
}

/** H36: confirma el abandono en el modal propio y espera el lobby. */
export async function confirmLeave(page: Page) {
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Sí, abandonar" }).click();
  await expect(page.getByRole("heading", { name: "Sala de partidas" })).toBeVisible();
}
