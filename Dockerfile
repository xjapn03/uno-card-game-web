# ============================================================================
# Dockerfile (multi-stage) del frontend UNO Capstone
# ----------------------------------------------------------------------------
# 1. build: instala dependencias y compila la SPA (Vite) con las variables
#    de entorno del backend (API + WebSocket) inyectadas en build-time.
# 2. runtime: nginx alpine sirve dist/ con fallback SPA (react-router).
# ============================================================================

# ---------- Etapa build: compila la SPA ----------
# H54: versiones menores fijadas (builds reproducibles).
FROM node:22.23.2-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .

# API REST relativa al mismo origen (nginx proxea /api hacia el servicio api):
# el navegador (PC o dispositivo LAN) no necesita CORS ni el puerto 3000 para
# REST. El SOCKET tambien va al MISMO origen (nginx proxea /socket.io con
# upgrade WebSocket): sin VITE_SOCKET_URL el cliente se conecta al origen que
# lo sirve. Solo se define esta variable en despliegues SIN proxy inverso
# (p. ej. dev local), nunca una IP fija del host.
ARG VITE_API_URL=/api
ARG VITE_SOCKET_URL=
ENV VITE_API_URL=$VITE_API_URL VITE_SOCKET_URL=$VITE_SOCKET_URL
RUN npm run build

# ---------- Etapa runtime: nginx ----------
# H54: version menor fijada (nginx 1.29.x, alpine).
FROM nginx:1.29.8-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
