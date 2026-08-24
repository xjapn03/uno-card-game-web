/**
 * Placeholder del feature `fe-lobby-and-waiting-room`.
 * Sala de espera: jugadores (GET /players), ready (POST /ready),
 * start (POST /start, solo creador) y deal (POST /deal).
 */
export default function WaitingRoomPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-4 py-6">
      <h1 className="text-2xl font-black text-white">Sala de espera</h1>
      <section className="rounded-2xl bg-slate-900 p-6 ring-1 ring-slate-700">
        <p className="text-sm text-slate-400">Cargando jugadores...</p>
      </section>
    </main>
  );
}
