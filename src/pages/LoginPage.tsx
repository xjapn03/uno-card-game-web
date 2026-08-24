import { Navigate } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";

/**
 * Placeholder del feature `fe-auth-flow`. Solo muestra la estructura;
 * el formulario con React Hook Form + Zod se implementa en esa rama.
 */
export default function LoginPage() {
  const token = useAuthStore((state) => state.token);
  if (token) return <Navigate to="/" replace />;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4">
      <h1 className="text-3xl font-black tracking-tight text-white">UNO</h1>
      <form className="flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-slate-900 p-6 ring-1 ring-slate-700">
        <Input label="Usuario" name="username" autoComplete="username" />
        <Input label="Contrasena" name="password" type="password" autoComplete="current-password" />
        <Button type="submit" className="mt-2">
          Iniciar sesion
        </Button>
        <p className="text-center text-sm text-slate-400">
          No tienes cuenta?{" "}
          <a href="/register" className="text-uno-blue hover:underline">
            Registrate
          </a>
        </p>
      </form>
    </main>
  );
}
