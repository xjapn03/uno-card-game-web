# ============================================================================
# Dockerfile (multi-stage) del frontend UNO Capstone
# ----------------------------------------------------------------------------
# 1. build: instala dependencias y compila la SPA (Vite) con las variables
#    de entorno del backend (API + WebSocket) inyectadas en build-time.
# 2. runtime: nginx alpine sirve dist/ con fallback SPA (react-router).
# ============================================================================

# ---------- Etapa build: compila la SPA ----------
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .

# API REST relativa al mismo origen (nginx proxea /api hacia el servicio api):
# el navegador (PC o dispositivo LAN) no necesita CORS ni el puerto 3000 para
# REST. El SOCKET va DIRECTO al puerto 3000 del host (funciona en la LAN y en
# la PC); se sobrescribe con ARG si cambia la IP.
ARG VITE_API_URL=/api
ARG VITE_SOCKET_URL=http://192.168.1.11:3000
ENV VITE_API_URL=$VITE_API_URL VITE_SOCKET_URL=$VITE_SOCKET_URL
RUN npm run build

# ---------- Etapa runtime: nginx ----------
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
