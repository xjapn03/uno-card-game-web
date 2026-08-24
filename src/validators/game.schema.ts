import { z } from "zod";

/**
 * Reglas de validacion en cliente con el MISMO shape que valida el backend
 * (src/validators/game-session.validator.js): titulo obligatorio y maxPlayers
 * entero >= 2. El backend sigue siendo la autoridad.
 */
export const createGameSchema = z.object({
  title: z.string().trim().min(1, "El titulo es obligatorio."),
  maxPlayers: z.coerce
    .number()
    .int("El numero maximo de jugadores debe ser un entero mayor o igual a 2.")
    .min(2, "El numero maximo de jugadores debe ser un entero mayor o igual a 2."),
});

export type CreateGameFormValues = z.infer<typeof createGameSchema>;
