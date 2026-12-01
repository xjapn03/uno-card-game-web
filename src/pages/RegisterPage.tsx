import { Navigate } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";
import { RegisterForm } from "../components/auth/RegisterForm";

export default function RegisterPage() {
  const token = useAuthStore((state) => state.token);
  if (token) return <Navigate to="/" replace />;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4">
      <h1 className="text-3xl font-black tracking-tight text-white">Crear cuenta</h1>
      <div className="w-full max-w-sm rounded-2xl bg-slate-900 p-6 ring-1 ring-slate-700">
        <RegisterForm />
        <p className="mt-4 text-center text-sm text-slate-400">
          Ya tienes cuenta?{" "}
          <a href="/login" className="text-uno-blue hover:underline">
            Inicia sesion
          </a>
        </p>
      </div>
    </main>
  );
}
