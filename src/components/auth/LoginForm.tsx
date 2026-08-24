import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation, useNavigate } from "react-router-dom";
import { toApiError } from "../../api/http";
import { useLogin } from "../../hooks/useAuth";
import { loginSchema, type LoginFormValues } from "../../validators/auth.schema";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

/**
 * Formulario de login (React Hook Form + Zod, mismas reglas que el backend).
 * Tras autenticarse redirige al intento original (AuthGuard) o al lobby.
 */
export const LoginForm = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useLogin();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await login.mutateAsync(values);
      const from = (location.state as { from?: string } | null)?.from ?? "/";
      navigate(from, { replace: true });
    } catch (error) {
      const apiError = toApiError(error);
      setError("root", {
        message: apiError.errors[0] ?? "Error inesperado.",
      });
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Input
        label="Usuario"
        error={errors.username?.message}
        autoComplete="username"
        {...register("username")}
      />
      <Input
        label="Contrasena"
        type="password"
        error={errors.password?.message}
        autoComplete="current-password"
        {...register("password")}
      />
      {errors.root && (
        <p role="alert" className="text-sm text-uno-red">
          {errors.root.message}
        </p>
      )}
      <Button type="submit" className="mt-2" disabled={isSubmitting}>
        Iniciar sesion
      </Button>
    </form>
  );
};
