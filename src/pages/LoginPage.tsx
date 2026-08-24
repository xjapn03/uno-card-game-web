import { Navigate } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";
import { LoginForm } from "../components/auth/LoginForm";

export default function LoginPage() {
  const token = useAuthStore((state) => state.token);
  if (token) return <Navigate to="/" replace />;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4">
      <h1 className="text-3xl font-black tracking-tight text-white">UNO</h1>
      <div className="w-full max-w-sm rounded-2xl bg-slate-900 p-6 ring-1 ring-slate-700">
        <LoginForm />
        <p className="mt-4 text-center text-sm text-slate-400">
          No tienes cuenta?{" "}
          <a href="/register" className="text-uno-blue hover:underline">
            Registrate
          </a>
        </p>
      </div>
    </main>
  );
}
