import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { toApiError } from "../../api/http";
import { useRegister } from "../../hooks/useAuth";
import { registerSchema, type RegisterFormValues } from "../../validators/auth.schema";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

/**
 * Formulario de registro (React Hook Form + Zod, mismas reglas que el
 * backend). Tras crear la cuenta hace auto-login y redirige al lobby.
 */
export const RegisterForm = () => {
  const navigate = useNavigate();
  const registerUser = useRegister();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: "", email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await registerUser.mutateAsync(values);
      navigate("/", { replace: true });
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
        label="Email"
        type="email"
        error={errors.email?.message}
        autoComplete="email"
        {...register("email")}
      />
      <Input
        label="Contrasena"
        type="password"
        error={errors.password?.message}
        autoComplete="new-password"
        {...register("password")}
      />
      {errors.root && (
        <p role="alert" className="text-sm text-uno-red">
          {errors.root.message}
        </p>
      )}
      <Button type="submit" className="mt-2" disabled={isSubmitting}>
        Registrarme
      </Button>
    </form>
  );
};
