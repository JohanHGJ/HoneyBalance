# ============================================
# Etapa de construccion (Build Stage)
# ============================================
FROM node:22-alpine AS build
WORKDIR /app

# Copiar archivos de dependencias primero (cachear npm install)
COPY package.json package-lock.json ./
RUN npm ci

# Copiar el resto del codigo fuente
COPY . .

# Build de produccion
RUN npx ng build --configuration=production

# ============================================
# Etapa final - Nginx para servir archivos estaticos
# ============================================
FROM nginx:alpine AS final

# Copiar configuracion de nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiar archivos compilados de Angular
COPY --from=build /app/dist/honeybalance-angular/browser /usr/share/nginx/html

# Usar usuario no-root
RUN chown -R nginx:nginx /usr/share/nginx/html && \
    chown -R nginx:nginx /var/cache/nginx && \
    chown -R nginx:nginx /var/log/nginx && \
    touch /var/run/nginx.pid && \
    chown nginx:nginx /var/run/nginx.pid

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
