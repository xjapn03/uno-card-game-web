import { appendFileSync, readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Rastreo de usuarios creados por la corrida E2E (config: workers: 1, sin
 * races). El globalTeardown los borra de la BD al terminar para que la suite
 * NO contamine el leaderboard real con victorias fantasma de 0 pts (los
 * abandonos en mesa registraban score 0 + fila de victoria).
 *
 * Auto-sanacion: si una corrida se interrumpe (crash/CTRL+C), sus usuarios
 * quedan en el archivo y la SIGUIENTE corrida los limpia en su teardown.
 */
const FILE = fileURLToPath(new URL(".tracked-users.txt", import.meta.url));

export const trackUser = (username: string): void => {
  try {
    appendFileSync(FILE, `${username}\n`, "utf8");
  } catch {
    // Sin permisos de FS no bloquea la suite; solo se pierde la limpieza.
  }
};

export const readTrackedUsers = (): string[] => {
  try {
    return readFileSync(FILE, "utf8")
      .split("\n")
      .map((name) => name.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
};

export const clearTrackedUsers = (): void => {
  try {
    rmSync(FILE, { force: true });
  } catch {
    // no-op
  }
};
