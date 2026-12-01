# UNO Card Game — Web

![CI](https://github.com/xjapn03/uno-card-game-web/actions/workflows/ci.yml/badge.svg)
![License](https://img.shields.io/badge/License-MIT-green.svg)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Playwright](https://img.shields.io/badge/E2E-Playwright-2EAD33?logo=playwright&logoColor=white)

Single-page application for a digital **UNO** card game, built with React 19, Vite and TypeScript. It consumes the [UNO Card Game API](https://github.com/xjapn03/uno-card-game-api) over REST and Socket.IO.

## Overview

A typed front end for authentication, lobby, waiting room and the live game table. REST contracts and socket payloads are typed in `src/types` and verified against the backend, so the UI stays in sync with the real protocol.

## Features

- **Auth flows:** login/register with persisted session (Zustand + storage).
- **Lobby & waiting room:** create/join games, player roster and ready state.
- **Live game table:** hand rendering, plays, draws, UNO challenges and turn/direction state driven by Socket.IO events.
- **Server state:** TanStack Query for fetching with cache/invalidation; socket events update the live store.
- **UX:** GSAP timelines for deal/play/celebrate animations, responsive hand layout, Tailwind design tokens.
- **Validation:** React Hook Form + Zod schemas aligned with the API.
- **Testing:** Vitest + Testing Library for unit/integration, Playwright for E2E flows.

## Tech stack

| Area | Technology |
|---|---|
| Build | Vite 8 |
| Framework | React 19, TypeScript 5.9 |
| State | Zustand 5, TanStack Query 5 |
| Real-time | socket.io-client 4.8 |
| Styling | Tailwind CSS 4 |
| Animation | GSAP 3 |
| Forms | React Hook Form + Zod |
| Testing | Vitest, Testing Library, Playwright |

## Getting started

### Prerequisites
- Node.js 22+
- The API running locally (see the backend README)

### Local

```bash
cp .env.example .env      # VITE_API_URL, VITE_SOCKET_URL
npm ci
npm run dev               # http://localhost:5173
```

### Docker

```bash
docker build -t uno-card-game-web .
docker run --rm -p 8080:80 uno-card-game-web
```

## Testing

```bash
npm test                  # Vitest
npm run test:e2e          # Playwright E2E (requires the stack running)
```

## CI/CD

- `.github/workflows/ci.yml` — installs, runs Vitest, builds the production bundle and uploads `dist` as an artifact.
- `.github/workflows/release.yml` — on `v*` tags, builds the bundle, zips it and publishes a GitHub Release with generated notes.

## Project structure

```
src/
├── api/          typed REST clients
├── sockets/      socket.io client + event map
├── store/        auth and game stores (Zustand)
├── components/   cards, table, lobby, modals, UI primitives
├── pages/        Login, Register, Lobby, WaitingRoom, GamePage
├── hooks/         auth, socket and responsive helpers
├── animations/   GSAP timelines
├── types/        REST + WebSocket contracts
└── router.tsx    routes with code-splitting and auth guard
```

## License

MIT — see [LICENSE](./LICENSE).
