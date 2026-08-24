import { z } from "zod";

/**
 * Reglas de validacion en cliente con el MISMO shape que valida el backend
 * (src/validators/user.validator.js): username >= 3 caracteres, email con
 * el mismo regex, password >= 8 caracteres. El backend sigue siendo la
 * autoridad; esto solo evita round-trips por errores de forma.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "El nombre de usuario es obligatorio.")
    .min(3, "El nombre de usuario debe tener al menos 3 caracteres."),
  email: z
    .string()
    .trim()
    .regex(EMAIL_REGEX, "El email debe ser un correo valido."),
  password: z
    .string()
    .min(8, "La contrasena debe tener al menos 8 caracteres."),
});

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "El nombre de usuario es obligatorio."),
  password: z
    .string()
    .min(1, "La contrasena es obligatoria."),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;
export type LoginFormValues = z.infer<typeof loginSchema>;
