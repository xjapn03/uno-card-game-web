import { test, expect } from "@playwright/test";
import {
  cancelReady,
  confirmLeave,
  createGame,
  currentPlayerName,
  dealCards,
  joinGame,
  markReady,
  playFirstPlayableCard,
  registerUser,
  startGame,
  uniqueName,
} from "./helpers";

/**
 * Flujo E2E completo contra el backend real (PLAN-FRONTEND §11):
 * registro x3 -> crear partida -> unirse -> listos -> iniciar -> repartir
 * -> jugar en la mesa por socket en ambos sentidos.
 *
 * Se usan 3 jugadores a proposito: con 2, un Skip/Reverse/Draw Two devuelve
 * el turno al mismo jugador y el test no podria asumir que "el turno avanza".
 * Con 3+, cualquier carta avanza el turno (determinista).
 */
test("tres jugadores juegan una partida UNO completa por socket", async ({ browser }) => {
  const ctx1 = await browser.newContext();
  const ctx2 = await browser.newContext();
  const ctx3 = await browser.newContext();
  const p1 = await ctx1.newPage();
  const p2 = await ctx2.newPage();
  const p3 = await ctx3.newPage();

  const suffix = uniqueName("");
  const u1 = `alice${suffix}`;
  const u2 = `bob${suffix}`;
  const u3 = `carlos${suffix}`;
  const title = `Partida ${suffix}`;
  const password = "12345678";

  try {
    // Creador registra y crea la partida (3 jugadores).
    await registerUser(p1, u1, `${u1}@test.com`, password);
    const gameId = await createGame(p1, title, 3);

    // Los otros dos se registran y se unen.
    await registerUser(p2, u2, `${u2}@test.com`, password);
    await joinGame(p2, title, gameId);
    await registerUser(p3, u3, `${u3}@test.com`, password);
    await joinGame(p3, title, gameId);

    // Sala: todos listos, el creador inicia y reparte.
    await markReady(p1);
    await markReady(p2);
    await markReady(p3);
    await startGame(p1);
    await dealCards(p1, gameId);

    // Todos entran a la mesa.
    await p2.goto(`/games/${gameId}/table`);
    await p3.goto(`/games/${gameId}/table`);
    await expect(p2.getByTestId("player-hand")).toBeVisible();
    await expect(p3.getByTestId("player-hand")).toBeVisible();

    // El creador (primer jugador, en turno) juega una carta.
    await expect(p1.getByTestId("player-hand")).toBeVisible();
    await expect(p1.getByTestId("turn-indicator")).toContainText("Tu turno");
    await playFirstPlayableCard(p1);

    // Con 3 jugadores el turno SIEMPRE sale del jugador actual.
    await expect(p1.getByTestId("turn-indicator")).not.toContainText("Tu turno");

    // Quien quedo en turno lo ve (broadcast), y el otro rival tambien recibio.
    const onTurn = await currentPlayerName(p1, u1);
    const onTurnPage = onTurn === u2 ? p2 : p3;
    const otherPage = onTurnPage === p2 ? p3 : p2;
    await expect(onTurnPage.getByTestId("turn-indicator")).toContainText("Tu turno");
    await expect(otherPage.getByTestId("turn-indicator")).not.toContainText("Tu turno");

    // El jugador en turno juega de vuelta: round-trip en sentido inverso.
    await playFirstPlayableCard(onTurnPage);
    await expect(onTurnPage.getByTestId("turn-indicator")).not.toContainText("Tu turno");

    // Tercera ronda: con mas jugadas la partida ejercita comodines y
    // penalidades cuando aparecen (playFirstPlayableCard los maneja: abre el
    // selector de color en wilds, respeta el color activo y roba si no hay
    // jugables).
    const onTurn2 = await currentPlayerName(p1, u1);
    const onTurn2Page = onTurn2 === u1 ? p1 : onTurn2 === u2 ? p2 : p3;
    await playFirstPlayableCard(onTurn2Page);
    await expect(onTurn2Page.getByTestId("turn-indicator")).not.toContainText("Tu turno");
  } finally {
    await ctx1.close();
    await ctx2.close();
    await ctx3.close();
  }
});

test("unready: quien se marco listo puede desmarcarse y volver (H35)", async ({ browser }) => {
  const ctx1 = await browser.newContext();
  const ctx2 = await browser.newContext();
  const p1 = await ctx1.newPage();
  const p2 = await ctx2.newPage();

  const suffix = uniqueName("");
  const u1 = `u1${suffix}`;
  const u2 = `u2${suffix}`;
  const title = `Partida ${suffix}`;
  const password = "12345678";

  try {
    // Creador + un jugador mas.
    await registerUser(p1, u1, `${u1}@test.com`, password);
    const gameId = await createGame(p1, title, 2);
    await registerUser(p2, u2, `${u2}@test.com`, password);
    await joinGame(p2, title, gameId);

    // Ambos listos -> el creador puede iniciar.
    await markReady(p1);
    await markReady(p2);
    await expect(p1.getByRole("button", { name: "Iniciar partida" })).toBeEnabled();

    // p2 se desmarca -> ya no todos listos -> el boton se deshabilita.
    await cancelReady(p2);
    await expect(p1.getByRole("button", { name: "Iniciar partida" })).toBeDisabled();

    // p2 se vuelve a marcar -> listo de nuevo.
    await markReady(p2);
    await expect(p1.getByRole("button", { name: "Iniciar partida" })).toBeEnabled();
  } finally {
    await ctx1.close();
    await ctx2.close();
  }
});

test("abandonar desde la sala pide confirmacion en modal y vuelve al lobby (H36)", async ({ browser }) => {
  const ctx1 = await browser.newContext();
  const ctx2 = await browser.newContext();
  const p1 = await ctx1.newPage();
  const p2 = await ctx2.newPage();

  const suffix = uniqueName("");
  const u1 = `u1${suffix}`;
  const u2 = `u2${suffix}`;
  const title = `Partida ${suffix}`;
  const password = "12345678";

  try {
    await registerUser(p1, u1, `${u1}@test.com`, password);
    const gameId = await createGame(p1, title, 2);
    await registerUser(p2, u2, `${u2}@test.com`, password);
    await joinGame(p2, title, gameId);

    // p2 abandona: se abre el modal propio (no window.confirm) y se confirma.
    await p2.getByRole("button", { name: "Abandonar partida" }).click();
    await confirmLeave(p2);

    // El roster de p1 se actualiza: u2 ya no aparece.
    await expect(p1.getByText(u2)).toHaveCount(0);
  } finally {
    await ctx1.close();
    await ctx2.close();
  }
});

test("un jugador abandona la mesa con confirmacion y el resto sigue (H36)", async ({ browser }) => {
  const ctx1 = await browser.newContext();
  const ctx2 = await browser.newContext();
  const ctx3 = await browser.newContext();
  const p1 = await ctx1.newPage();
  const p2 = await ctx2.newPage();
  const p3 = await ctx3.newPage();

  const suffix = uniqueName("");
  const u1 = `alice${suffix}`;
  const u2 = `bob${suffix}`;
  const u3 = `carlos${suffix}`;
  const title = `Partida ${suffix}`;
  const password = "12345678";

  try {
    await registerUser(p1, u1, `${u1}@test.com`, password);
    const gameId = await createGame(p1, title, 3);
    await registerUser(p2, u2, `${u2}@test.com`, password);
    await joinGame(p2, title, gameId);
    await registerUser(p3, u3, `${u3}@test.com`, password);
    await joinGame(p3, title, gameId);

    await markReady(p1);
    await markReady(p2);
    await markReady(p3);
    await startGame(p1);
    await dealCards(p1, gameId);

    // Todos en la mesa.
    await p2.goto(`/games/${gameId}/table`);
    await p3.goto(`/games/${gameId}/table`);
    await expect(p1.getByTestId("player-hand")).toBeVisible();
    await expect(p2.getByTestId("player-hand")).toBeVisible();
    await expect(p3.getByTestId("player-hand")).toBeVisible();

    // p3 abandona la mesa con el modal propio.
    await p3.getByRole("button", { name: "Abandonar" }).click();
    await confirmLeave(p3);

    // p1 sigue en la mesa (la partida NO termina con 2 de 3 jugadores).
    await expect(p1.getByTestId("player-hand")).toBeVisible();
    await expect(p1.getByTestId("turn-indicator")).toBeVisible();
  } finally {
    await ctx1.close();
    await ctx2.close();
    await ctx3.close();
  }
});
