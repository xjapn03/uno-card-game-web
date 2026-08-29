import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readTrackedUsers, clearTrackedUsers } from "./tracked-users";

/**
 * Limpieza post-corrida (E2E): borra de la BD los usuarios creados por la
 * suite y sus filas asociadas (partidas, players, scores), en orden de FK.
 * La suite corre contra el stack docker (runbook), asi que se limpia via
 * `docker compose exec` desde el repo backend (ahi vive el compose file).
 * Si docker no esta disponible, avisa y sigue: la corrida ya termino y la
 * proxima re-intentara (auto-sanacion via el archivo de rastreo).
 */
export default function globalTeardown(): void {
  const users = readTrackedUsers();
  if (users.length === 0) {
    clearTrackedUsers();
    return;
  }

  const names = users.map((name) => `'${name.replace(/'/g, "''")}'`).join(", ");
  const sql = [
    `DELETE FROM scores WHERE "playerId" IN (SELECT p.id FROM players p JOIN users u ON u.id = p."userId" WHERE u.username IN (${names})) OR "gameId" IN (SELECT g.id FROM games g JOIN users u ON u.id = g."creatorId" WHERE u.username IN (${names}));`,
    `DELETE FROM game_players WHERE "userId" IN (SELECT id FROM users WHERE username IN (${names})) OR "gameId" IN (SELECT g.id FROM games g WHERE g."creatorId" IN (SELECT id FROM users WHERE username IN (${names})));`,
    `DELETE FROM games WHERE "creatorId" IN (SELECT id FROM users WHERE username IN (${names}));`,
    `DELETE FROM players WHERE "userId" IN (SELECT id FROM users WHERE username IN (${names}));`,
    `DELETE FROM users WHERE username IN (${names});`,
  ].join(" ");

  try {
    // El SQL va entre comillas dobles del shell; las internas se escapan.
    const escaped = sql.replace(/"/g, '\\"');
    execSync(
      `docker compose exec -T db psql -U postgres -d uno_capstone -c "${escaped}"`,
      {
        cwd: fileURLToPath(new URL("../../UNO-capstone", import.meta.url)),
        stdio: "inherit",
      }
    );
    console.log(`[e2e-teardown] BD limpia: ${users.length} usuario(s) de test eliminado(s).`);
  } catch (error) {
    console.warn(
      "[e2e-teardown] No se pudo limpiar la BD (¿docker caido?):",
      (error as Error).message
    );
  } finally {
    clearTrackedUsers();
  }
}
