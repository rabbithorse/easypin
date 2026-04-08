# Stage 1: build web-b
FROM node:20-alpine AS build-web-b
WORKDIR /app
COPY web-b/package*.json ./
RUN npm ci
COPY web-b/ ./
RUN npm run build

# Stage 2: build web-p
FROM node:20-alpine AS build-web-p
WORKDIR /app
COPY web-p/package*.json ./
RUN npm ci
COPY web-p/ ./
RUN npm run build

# Stage 3: nginx
FROM nginx:alpine
COPY --from=build-web-b /app/dist /data/ep/web-b
COPY --from=build-web-p /app/dist /data/ep/web-p
COPY nginx/nginx.conf /etc/nginx/nginx.conf

EXPOSE 80
