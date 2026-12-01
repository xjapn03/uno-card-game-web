# UNO Capstone — Frontend (SPA)

[![Vite](https://img.shields.io/badge/Vite-8.2-646CFF?logo=vite&logoColor=white)](package.json)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](package.json)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-38BDF8?logo=tailwindcss&logoColor=white)](package.json)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?logo=socket.io&logoColor=white)](package.json)

[![Vitest](https://img.shields.io/badge/tests-Vitest-C21325?logo=vitest&logoColor=white)](package.json)
[![Playwright](https://img.shields.io/badge/E2E-Playwright-2EAD33?logo=playwright&logoColor=white)](package.json)

Cliente web del proyecto final de Programacion 4: version digital del juego de
cartas **UNO**. Consume el backend documentado en el README de
`UNO-capstone` (Node 18 + Express 5 + Sequelize + PostgreSQL + Socket.IO 4.8.3,
JWT + blacklist, estado de partida en memoria).

El contrato REST y los eventos de socket que consume este frontend estan
tipados en `src/types/index.ts` y **verificados** contra el codigo real del
backend (no contra un contrato ideal).

---

## Stack

| Categoria | Eleccion | Por que |
|---|---|---|
| Build tool | **Vite 8** | HMR, build optimizado con code-splitting por ruta |
| Framework | **React 19 + TypeScript 5.9** | Tipar payloads de REST y socket (evita bugs tipo `gameId` string vs number) |
| Estado global | **Zustand 5** | Store simple para partida/auth, sin boilerplate de Redux |
| Datos server | **TanStack Query 5** | Cache, reintentos e invalidacion para login/historial/scores |
| Tiempo real | **socket.io-client 4.8.3** | Misma version mayor que el servidor (protocolo no intercambiable) |
| Estilos | **Tailwind CSS 4** | Layout responsive mobile-first + tokens de theming UNO |
| Animaciones | **GSAP 3 (+ @gsap/react)** | Control fino de timelines (reparto, arco de carta, shake) |
| Formularios | **React Hook Form + Zod** | Validacion en cliente con el mismo shape que el backend |
| Testing | **Vitest + Testing Library + Playwright** | Unit/integracion y E2E contra el backend en Docker |

---

## Arquitectura

```
src/
├── api/          → Clientes REST tipados (http.ts + auth/games/game-state)
├── sockets/      → Instancia unica de socket.io-client + mapa de eventos
├── store/        → auth.store (Zustand + persist) y game.store (esqueleto)
├── components/   → cards/, table/, lobby/, modals/, ui/ (design system base)
├── pages/        → Login, Register, Lobby, WaitingRoom, GamePage
├── hooks/        → useAuth, useGameSocket, useResponsiveHand
├── animations/   → Timelines GSAP (deal, play, draw, celebrate)
├── types/        → Contrato REST + WebSocket verificado contra el backend
├── router.tsx    → Rutas con code-splitting (React.lazy) + guard de auth
└── main.tsx
```

### Reglas de integracion clave (verificadas)

- **`GET /games/:id/players`** devuelve `[{ user_id, user, is_ready }]`
  (contrato nuevo, backend `feature/fe-players-roster`) — la sala de espera
  usa `is_ready`; "Desafiar" y el historial usan `user_id`.
- **Payloads de socket enriquecidos** (backend `feature/fe-socket-state-payloads`):
  `cards-dealt`, `card-played`, `card-drawn` y `uno-challenged` incluyen
  `current_player`, `direction`, `deck_remaining` y `cards` (conteo del jugador
  afectado) — el frontend sincroniza turno/mazo sin polling.
- **`cards-dealt` NO trae el estado completo** → al recibirlo se refetchea
  `GET /games/:id/state` + `GET /games/:id/hand` para hidratar las manos.
- **`card-drawn` se emite al room sin la carta** → el cliente solo revela la
  carta robada al `user_id` propio via `hand-updated`; los demas solo ven el conteo.
- **`card-played`** trae `game_over`/`winner`/`score` cuando la partida termina.
- **Store en vivo**: se hidrata con GET y luego se actualiza SOLO con eventos de
  socket. Nunca mezclar lecturas parciales (PLAN-FRONTEND §6.1).
- **Feedback optimista controlado**: la UI anima de inmediato pero espera la
  confirmacion del backend (ACK callback en `play-card`/`draw-card`) antes de dar
  la jugada por hecha (§6.4).
- **Paridad de reglas**: test de paridad (`test(parity)`) verifica que las reglas
  del validator del frontend (`card-play.ts`) coinciden con las del backend
  (`card-play.validator.js`).
- **Accesibilidad**: toast con `role="alert"`, modal con focus trap, labels de
  color en cartas para screen readers (`fix(a11y)`).

---

## Requisitos

- Node.js >= 22 (Vite 8)
- Backend corriendo en `http://localhost:3000` (ver README de `UNO-capstone`)

## Setup

```bash
npm install

# 1. Configurar entorno
cp .env.example .env
# Editar si el backend no corre en localhost:3000

# 2. Backend: CORS para este origen (en UNO-capstone/.env)
# CORS_ORIGIN=http://localhost:5173

# 3. Levantar frontend
npm run dev
# → http://localhost:5173
```

## Variables de entorno

| Variable | Default | Descripcion |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000/api` | Base del backend REST |
| `VITE_SOCKET_URL` | `http://localhost:3000` | Base del backend WebSocket |

> **H57 — build-time, no runtime:** las variables `VITE_*` se inyectan en el
> bundle de produccion (Vite). Cambiar la URL del backend (p. ej. la IP de la
> demo) exige REBUILD, no basta con editar el `.env` del contenedor. En
> Docker el default es relativo (`/api` y mismo origen via nginx), asi que el
> build no lleva IPs fijas.

> **H58 — sesion JWT (limitacion conocida):** el token vive 1h y se guarda en
> localStorage. REST expira con 401 (el interceptor recarga a /login), pero el
> socket NO revalida el token por evento: la conexion sigue viva tras expirar
> el JWT hasta la proxima reconexion. Aceptable para el capstone; una sesion
> mas estricta usaria cookies httpOnly + refresh token.

## Comandos

| Comando | Descripcion |
|---|---|
| `npm run dev` | Dev server con HMR |
| `npm run build` | Typecheck (`tsc -b`) + build de produccion |
| `npm run typecheck` | Typecheck de TS |
| `npm test` | Suites Vitest (unit/integracion) |
| `npm run test:coverage` | Tests + reporte de cobertura (lcov) |
| `npm run e2e` | Suite Playwright contra el backend real (requiere PostgreSQL en :5432) |

### E2E (Playwright)

```bash
# El config levanta (o reutiliza) el backend UNO-capstone y el frontend.
npx playwright test
```

Flujo cubierto (`e2e/full-game.spec.ts`): 3 jugadores se registran, crean una
partida, se unen, se marcan listos, inician, reparten y juegan por socket en
ambos sentidos (H50: 3 rondas, cubriendo comodines y penalidades cuando
aparecen). Ademas: toggle de "listo" (H35), abandono con modal propio desde
la sala y desde la mesa (H36), y verificacion de paridad de reglas cliente/servidor.
Se usan 3 jugadores a proposito: con 2, un Skip/Reverse/Draw Two devuelve el
turno al mismo jugador y el test no puede asumir que avanza.

---

## GitFlow

- `main`: releases. Contiene la base de estructura y arquitectura.
- `develop`: integracion. Nace de `main`.
- `feature/*`: cada feature de UI sale de `develop` y se integra por MR.

Estado de ramas (ver `PLAN-FRONTEND-UNO-CAPSTONE.md` §13):

- ✅ `fe-auth-flow` — login/registro/logout + auth.store (merged a develop)
- ✅ `fe-lobby-and-waiting-room` — listar/crear/unirse/ready/start (merged)
- ✅ `fe-socket-integration` — useGameSocket, game.store, reconexion (merged)
- ✅ `fe-game-table-ui` — mesa completa (mano, mazo, descarte, turno, UNO, modales) (merged)
- ✅ `fe-gsap-animations` — timelines GSAP (reparto, jugar, robar, UNO, victoria) (merged)
- ✅ `fe-responsive-mobile` — abanico responsive, safe-areas, seleccion por toque (merged)
- ✅ `fe-error-handling-and-toasts` — toasts REST + socket `error` + reconexion (merged)
- ✅ `fe-e2e-playwright` — flujo E2E completo contra el backend real
- ✅ `fe-history-panel` — panel de historial (drawer en mobile / sidebar en desktop)
- ✅ `fe-docker` — Dockerfile multi-stage + nginx proxy + socket directo
- ✅ `fix/game-realtime-ui` — cache cruzada entre partidas, guard por partida, socket nuevo
- ✅ `fix/stats-game` — leaderboard con scores por username

Commits en Conventional Commits, tests primero donde aplique (AAA).

---

## Ajustes de integracion al backend

Resueltos (merged en `UNO-capstone/develop`):

1. **`GET /games/:id/players`** devuelve `[{ user_id, user, is_ready }]`
   (`feature/fe-players-roster`).
2. **Payloads de socket enriquecidos** (`withTurnInfo` en `game.socket.js`):
   `current_player`, `direction`, `deck_remaining`, `cards`
   (`feature/fe-socket-state-payloads`).
3. **Invalidacion de cache por escritura** (`fix/cache-invalidate-on-write`):
   el memoize se limpia ante POST/PUT/DELETE exitosos, evitando `/players` y
   `/games/:id` stale en la sala (se elimino el workaround `cacheBust`).
4. **Evento privado `hand-updated`** tras play/draw/challenge (salas `user:${userId}`).
5. **`card-drawn` sin la `card` en el broadcast** al room (privacidad del robador).

> Nota: CORS ya esta implementado en el backend (HTTP y Socket.IO, via
> `CORS_ORIGIN`). El re-join de sala al reconectar es comportamiento del
> cliente (re-emitir `join` en cada `connect`).
