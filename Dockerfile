# Etapa 1: Build del frontend
FROM node:20-alpine AS build-stage
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm install

COPY frontend/ ./
RUN npm run build

# Etapa 2: Setup del backend y ambiente de producción
FROM node:20-alpine AS production-stage
WORKDIR /app

# Copiar frontend compilado a la ruta que espera el backend (/app/frontend/dist)
COPY --from=build-stage /app/frontend/dist ./frontend/dist

# Setup del backend
WORKDIR /app/backend
COPY backend/package*.json ./
# Instalamos solo las dependencias necesarias de producción
RUN npm install --omit=dev

COPY backend/ ./

# Exponer el puerto 3001 (el default en index.js)
EXPOSE 3001

# Comando de inicio
CMD ["npm", "start"]
