# Guía de Despliegue — HoneyBalance en Digital Ocean

> Stack: Angular 20 (SPA/nginx) + ASP.NET Core 8 + NeonDB (PostgreSQL) + Docker Compose + GitHub Actions CI/CD

---

## Arquitectura del despliegue

```
                    ┌─────────────────────────────────────────┐
                    │          DIGITAL OCEAN DROPLET           │
                    │                                          │
   Internet ──443──▶│  Nginx host (SSL termination)           │
             ──80───│       │                                  │
                    │       └──▶ localhost:8080                │
                    │                   │                      │
                    │    ┌──────────────▼───────────────┐      │
                    │    │     Docker Network            │      │
                    │    │     (honeybalance_net)        │      │
                    │    │                               │      │
                    │    │  ┌─────────────────────────┐  │      │
                    │    │  │  honeybalance_frontend   │  │      │
                    │    │  │  nginx:alpine  :80       │  │      │
                    │    │  │  Sirve Angular SPA       │  │      │
                    │    │  │  Proxy /api/ → backend   │  │      │
                    │    │  └───────────┬─────────────┘  │      │
                    │    │              │ /api/           │      │
                    │    │              ▼                 │      │
                    │    │  ┌─────────────────────────┐  │      │
                    │    │  │  honeyback_api           │  │      │
                    │    │  │  ASP.NET Core 8  :80     │  │      │
                    │    │  │  REST API + JWT + Rate   │  │      │
                    │    │  │  Limiting + Health Check │  │      │
                    │    │  └───────────┬─────────────┘  │      │
                    │    └─────────────┼────────────────-┘      │
                    │                  │ SSL/TLS (NeonDB)        │
                    └──────────────────┼─────────────────────────┘
                                       ▼
                             ┌──────────────────┐
                             │     NeonDB       │
                             │  PostgreSQL      │
                             │  Serverless      │
                             └──────────────────┘
```

### Flujo de CI/CD

```
git push origin main
       │
       ▼
GitHub Actions (runner de GitHub — el build NO ocurre en el Droplet)
  1. docker build (Angular → nginx:alpine  /  dotnet publish → aspnet:8.0)
  2. docker push → ghcr.io/TU_USER/honeybalance-{frontend,backend}:latest
       │
       ▼
SSH al Droplet  /opt/honeybalance/
  3. docker compose pull     ← solo descarga imagen pre-compilada
  4. docker compose up -d
  5. docker image prune -f
       │
       ▼
Verificación automática
  6. curl http://localhost:8080  →  HTTP 200
  7. Reporte éxito / fallo en GitHub Actions
```

---

## Stack de tecnologías

| Componente | Tecnología | Versión |
|---|---|---|
| Frontend | Angular SPA servido por nginx | 20.x |
| Backend | ASP.NET Core REST API | .NET 8 LTS |
| Base de datos | PostgreSQL (NeonDB serverless) | Externa |
| Contenedores | Docker Engine + Docker Compose v2 | Latest |
| Reverse Proxy | Nginx host (SSL) + Nginx container (SPA+proxy) | Latest |
| SSL | Let's Encrypt via Certbot | - |
| CI/CD | GitHub Actions | - |
| Registry | GitHub Container Registry (ghcr.io) | Gratuito |

---

## PARTE 1 — Preparación del Droplet

### 1.1 Especificaciones recomendadas

| Especificación | Recomendado | Mínimo |
|---|---|---|
| Plan | Basic (Regular) | Basic |
| RAM | **2 GB** | 1 GB + swap |
| vCPUs | 2 | 1 |
| Disco | 60 GB SSD | 25 GB SSD |
| OS | **Ubuntu 24.04 LTS** | Ubuntu 22.04 LTS |
| Costo aprox. | ~$18/mes | ~$6/mes |

> El build de Angular con Node 22 es intensivo en memoria. Con 1 GB RAM el build puede fallar
> (se hace en GitHub Actions, no en el Droplet, por lo que el Droplet solo ejecuta los contenedores ya compilados).
> Aun así, 2 GB es más cómodo para Docker + los dos contenedores en producción.

### 1.2 Acceso inicial y actualización del sistema

```bash
# Desde tu máquina local — primer acceso como root
ssh root@TU_IP_DROPLET

# Actualizar el sistema
apt update && apt upgrade -y && apt autoremove -y
```

### 1.3 Crear usuario no-root para el deploy

```bash
# Conectado como root en el Droplet
adduser deploy
usermod -aG sudo deploy

# Copiar llaves SSH de root al nuevo usuario
rsync --archive --chown=deploy:deploy ~/.ssh /home/deploy

# Verificar desde tu máquina local
ssh deploy@TU_IP_DROPLET
```

### 1.4 Configurar swap (necesario si el Droplet tiene 1 GB RAM)

```bash
# Conectado como deploy
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile

# Hacer el swap permanente tras reinicios
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# Verificar
free -h
```

### 1.5 Configurar firewall (UFW)

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh           # Puerto 22 — acceso SSH
sudo ufw allow 80/tcp        # HTTP (redirige a HTTPS)
sudo ufw allow 443/tcp       # HTTPS

sudo ufw enable
sudo ufw status
```

---

## PARTE 2 — Instalación de Docker y dependencias

### 2.1 Instalar Docker Engine

```bash
# Prerequisitos
sudo apt install -y ca-certificates curl gnupg lsb-release

# Clave GPG oficial de Docker
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
  | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

# Agregar repositorio estable
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
  https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Instalar Docker Engine + Docker Compose v2
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Agregar usuario deploy al grupo docker (evita usar sudo en cada comando docker)
sudo usermod -aG docker deploy

# IMPORTANTE: Cerrar sesión y volver a conectarse para que el grupo surta efecto
exit
ssh deploy@TU_IP_DROPLET

# Verificar instalación
docker --version
docker compose version
docker run --rm hello-world
```

### 2.2 Verificar Nginx (ya instalado con Certbot)

Como ya tienes HTTPS configurado con Certbot, Nginx ya está instalado. Solo verifica que esté activo:

```bash
sudo systemctl status nginx
# Si no estuviera corriendo: sudo systemctl enable --now nginx
```

### 2.3 Verificar Certbot (ya configurado)

```bash
# Verificar que el timer de renovación automática está activo
sudo systemctl status certbot.timer

# Verificar certificado existente
sudo certbot certificates
```

### 2.4 Instalar Fail2Ban (protección contra fuerza bruta SSH)

```bash
sudo apt install -y fail2ban
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

---

## PARTE 3 — Archivos de configuración en el Droplet

### 3.1 Estructura de directorios

```bash
sudo mkdir -p /opt/honeybalance
sudo chown deploy:deploy /opt/honeybalance
```

Estructura final en el servidor:

```
/opt/honeybalance/
├── docker-compose.yml    ← Orquestación de contenedores
└── .env                  ← Variables de entorno (NUNCA en Git)
```

### 3.2 Archivo `docker-compose.yml`

```bash
nano /opt/honeybalance/docker-compose.yml
```

> Reemplaza `TU_GITHUB_USER` con tu nombre de usuario de GitHub en minúsculas.

```yaml
# /opt/honeybalance/docker-compose.yml
services:

  frontend:
    image: ghcr.io/TU_GITHUB_USER/honeybalance-frontend:latest
    container_name: honeybalance_frontend
    ports:
      - "8080:80"           # Solo el frontend expone puerto al host; el backend no
    depends_on:
      backend:
        condition: service_healthy
    restart: unless-stopped
    networks:
      - honeybalance_net
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"

  backend:
    image: ghcr.io/TU_GITHUB_USER/honeybalance-backend:latest
    container_name: honeyback_api          # Este nombre lo usa el nginx del frontend
    environment:
      - ASPNETCORE_ENVIRONMENT=Docker
      - ConnectionStrings__conexion=${DATABASE_URL}
      - Jwt__Key=${JWT_KEY}
      - Jwt__Issuer=HoneyBack
      - Jwt__Audience=HoneyBack
      - Jwt__ExpirationMinutes=60
      - Cors__AllowedOriginsCsv=${CORS_ORIGINS}
      - Resend__ApiKey=${RESEND_API_KEY}
      - Database__ApplyMigrationsAtStartup=true
    restart: unless-stopped
    networks:
      - honeybalance_net
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:80/health"]
      interval: 30s
      timeout: 10s
      start_period: 60s
      retries: 3
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"

networks:
  honeybalance_net:
    name: honeybalance_net
    driver: bridge
```

**Por qué esta arquitectura:**
- El frontend (nginx:alpine) está expuesto al host en el puerto 8080.
- El backend (`honeyback_api`) NO tiene `ports:` expuestos al host — solo es accesible dentro de la red Docker, exactamente como lo espera el `nginx.conf` del frontend: `proxy_pass http://honeyback_api:80/api/`.
- El host nginx proxea HTTPS→ localhost:8080 → frontend nginx → [SPA o backend].

### 3.3 Archivo `.env`

```bash
nano /opt/honeybalance/.env
```

```bash
# /opt/honeybalance/.env
# NUNCA subir este archivo a Git — contiene secretos de producción

# NeonDB — Obtener desde tu dashboard de Neon (Project → Connection Details → Connection string)
# Formato URI: postgresql://USER:PASSWORD@ep-XXXX.REGION.aws.neon.tech/DBNAME?sslmode=require
DATABASE_URL=postgresql://USER:PASSWORD@ep-XXXXXX.us-east-2.aws.neon.tech/honeybalance?sslmode=require

# JWT Secret — Genera con: openssl rand -base64 64
# Debe ser una cadena larga y aleatoria (mínimo 64 caracteres)
JWT_KEY=REDACTED

# CORS — Dominios permitidos exactos (sin barra final), separados por coma
CORS_ORIGINS=https://honeybalance.online,https://www.honeybalance.online

# Resend API Key — Obtener desde resend.com → API Keys
RESEND_API_KEY=re_XXXXXXXXXXXXXXXXXXXXXXXXXX
```

Generar `JWT_KEY` segura:

```bash
openssl rand -base64 64
```

Asegurar permisos:

```bash
chmod 600 /opt/honeybalance/.env
ls -la /opt/honeybalance/.env
# Debe mostrar: -rw------- 1 deploy deploy ...
```

---

## PARTE 4 — Configurar Nginx para la aplicación

> Tu dominio ya tiene HTTPS y certificado Let's Encrypt configurado. Solo necesitas actualizar
> (o crear) el bloque de Nginx que redirige el tráfico al contenedor Docker del frontend.

### 4.1 Configuración nginx para HoneyBalance

Identifica el archivo de configuración actual de tu dominio:

```bash
# Ver qué sites están activos
ls /etc/nginx/sites-enabled/

# Editar el archivo que corresponde a tu dominio
sudo nano /etc/nginx/sites-available/TU_ARCHIVO_ACTUAL
```

Reemplaza su contenido con esta configuración que apunta al contenedor Docker:

```bash
sudo nano /etc/nginx/sites-available/honeybalance
```

```nginx
# Redirigir HTTP → HTTPS
server {
    listen 80;
    server_name tudominio.com www.tudominio.com;
    return 301 https://$host$request_uri;
}

# HTTPS principal
server {
    listen 443 ssl http2;
    server_name tudominio.com www.tudominio.com;

    # Certificados Let's Encrypt
    ssl_certificate     /etc/letsencrypt/live/tudominio.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tudominio.com/privkey.pem;
    include             /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam         /etc/letsencrypt/ssl-dhparams.pem;

    # Security headers (complementan los del SecurityHeadersMiddleware del backend)
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
    add_header X-Content-Type-Options    "nosniff" always;
    add_header X-Frame-Options           "SAMEORIGIN" always;
    add_header Referrer-Policy           "strict-origin-when-cross-origin" always;

    # Tamaño máximo (para exports PDF con jsPDF)
    client_max_body_size 10M;

    # Timeouts para generación de reportes
    proxy_connect_timeout 60s;
    proxy_send_timeout    120s;
    proxy_read_timeout    120s;

    # Todo el tráfico va al contenedor del frontend (que internamente proxea /api/ al backend)
    location / {
        proxy_pass         http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_set_header   Upgrade           $http_upgrade;
        proxy_set_header   Connection        'upgrade';
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Si el archivo era diferente, activar el nuevo y desactivar el anterior
sudo ln -sf /etc/nginx/sites-available/honeybalance /etc/nginx/sites-enabled/honeybalance

# Verificar sintaxis y recargar
sudo nginx -t && sudo systemctl reload nginx
```

### 4.2 Verificar renovación automática de SSL

Como Certbot ya está configurado, el timer de renovación existe. Solo confirma que sigue activo:

```bash
sudo systemctl status certbot.timer

# Simular renovación (sin modificar nada real)
sudo certbot renew --dry-run
```

---

## PARTE 5 — CI/CD con GitHub Actions

### 5.1 Generar llave SSH dedicada para GitHub Actions

Ejecuta esto en tu **máquina local** (Windows con Git Bash, o WSL):

```bash
# Generar par de llaves dedicado para CI/CD
ssh-keygen -t ed25519 -C "github-actions-honeybalance" \
  -f ~/.ssh/github_actions_honeybalance -N ""

# Ver la llave PÚBLICA (la agregarás al Droplet)
cat ~/.ssh/github_actions_honeybalance.pub

# Ver la llave PRIVADA (la agregarás a GitHub Secrets como DO_SSH_KEY)
cat ~/.ssh/github_actions_honeybalance
```

Agregar la llave pública al Droplet:

```bash
# Conectado como deploy en el Droplet
# Reemplaza LLAVE_PUBLICA_AQUI con el contenido de github_actions_honeybalance.pub
echo "LLAVE_PUBLICA_AQUI" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys

# Verificar
cat ~/.ssh/authorized_keys
```

### 5.2 Configurar GitHub Secrets

En **cada repositorio** de GitHub, ve a:
**Settings → Secrets and variables → Actions → New repository secret**

#### En el repo del Frontend (`honeybalance-angular`)

| Secret | Valor |
|---|---|
| `DO_HOST` | IP del Droplet (ej: `167.99.123.45`) |
| `DO_USER` | `deploy` |
| `DO_SSH_KEY` | Contenido completo de `~/.ssh/github_actions_honeybalance` (llave privada) |

#### En el repo del Backend (`HoneyBack`)

| Secret | Valor |
|---|---|
| `DO_HOST` | IP del Droplet |
| `DO_USER` | `deploy` |
| `DO_SSH_KEY` | Misma llave privada |

### 5.3 Hacer las imágenes ghcr.io accesibles desde el Droplet

Las imágenes en `ghcr.io` son privadas por defecto.

**Opción A — Hacer los paquetes públicos (más simple):**

En GitHub → Tu perfil → Packages → Selecciona la imagen → Package settings → Change visibility → Public

**Opción B — PAT con scope `read:packages` en el Droplet:**

```bash
# En el Droplet, usando un Personal Access Token de GitHub
# (GitHub → Settings → Developer settings → Personal access tokens → Fine-grained → read:packages)
echo "TU_GITHUB_PAT" | docker login ghcr.io -u TU_GITHUB_USER --password-stdin
# Las credenciales quedan en ~/.docker/config.json
```

### 5.4 Workflow del Frontend

Crea el archivo en el repositorio `honeybalance-angular`:

**`.github/workflows/deploy.yml`**

```yaml
name: Build & Deploy Frontend

on:
  push:
    branches: [ main ]
  workflow_dispatch:

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository_owner }}/honeybalance-frontend

jobs:
  build-and-push:
    name: Build & Push imagen Docker
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write

    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Configurar Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Login a GitHub Container Registry
        uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Metadata de la imagen
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}
          tags: |
            type=ref,event=branch
            type=sha,prefix=sha-
            type=raw,value=latest,enable=${{ github.ref == 'refs/heads/main' }}

      - name: Build y Push
        uses: docker/build-push-action@v5
        with:
          context: .
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  deploy:
    name: Deploy al Droplet
    runs-on: ubuntu-latest
    needs: build-and-push
    environment: production

    steps:
      - name: Deploy via SSH
        uses: appleboy/ssh-action@v1.0.3
        with:
          host: ${{ secrets.DO_HOST }}
          username: ${{ secrets.DO_USER }}
          key: ${{ secrets.DO_SSH_KEY }}
          script: |
            set -e
            cd /opt/honeybalance

            # Descargar la nueva imagen del frontend
            docker compose pull frontend

            # Reiniciar solo el frontend (el backend sigue corriendo)
            docker compose up -d --no-deps frontend

            # Limpiar imágenes antiguas
            docker image prune -f

            echo "Deploy del frontend completado"
            docker compose ps

      - name: Verificar health del frontend
        uses: appleboy/ssh-action@v1.0.3
        with:
          host: ${{ secrets.DO_HOST }}
          username: ${{ secrets.DO_USER }}
          key: ${{ secrets.DO_SSH_KEY }}
          script: |
            sleep 10
            HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8080)
            if [ "$HTTP_STATUS" = "200" ]; then
              echo "Frontend OK — HTTP $HTTP_STATUS"
            else
              echo "FALLO — Frontend respondio HTTP $HTTP_STATUS"
              docker compose logs frontend --tail=50
              exit 1
            fi
```

### 5.5 Workflow del Backend

Crea el archivo en el repositorio `HoneyBack`:

**`.github/workflows/deploy.yml`**

```yaml
name: Build & Deploy Backend

on:
  push:
    branches: [ main ]
  workflow_dispatch:

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository_owner }}/honeybalance-backend

jobs:
  build-and-push:
    name: Build & Push imagen Docker
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write

    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Configurar Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Login a GitHub Container Registry
        uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Metadata de la imagen
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}
          tags: |
            type=ref,event=branch
            type=sha,prefix=sha-
            type=raw,value=latest,enable=${{ github.ref == 'refs/heads/main' }}

      - name: Build y Push
        uses: docker/build-push-action@v5
        with:
          context: .
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  deploy:
    name: Deploy al Droplet
    runs-on: ubuntu-latest
    needs: build-and-push
    environment: production

    steps:
      - name: Deploy via SSH
        uses: appleboy/ssh-action@v1.0.3
        with:
          host: ${{ secrets.DO_HOST }}
          username: ${{ secrets.DO_USER }}
          key: ${{ secrets.DO_SSH_KEY }}
          script: |
            set -e
            cd /opt/honeybalance

            # Descargar la nueva imagen del backend
            docker compose pull backend

            # Reiniciar backend
            docker compose up -d --no-deps backend

            # Limpiar imágenes antiguas
            docker image prune -f

            echo "Deploy del backend completado"
            docker compose ps

      - name: Verificar health del backend
        uses: appleboy/ssh-action@v1.0.3
        with:
          host: ${{ secrets.DO_HOST }}
          username: ${{ secrets.DO_USER }}
          key: ${{ secrets.DO_SSH_KEY }}
          script: |
            # El start_period del healthcheck del backend es 60s
            echo "Esperando inicializacion del backend (migraciones EF Core + NeonDB)..."
            sleep 70

            HEALTH=$(docker inspect --format='{{.State.Health.Status}}' honeyback_api 2>/dev/null || echo "unknown")
            echo "Docker health status: $HEALTH"

            if [ "$HEALTH" = "healthy" ]; then
              echo "Backend OK — health check pasado"
            else
              echo "ADVERTENCIA — Backend status: $HEALTH. Logs recientes:"
              docker compose logs backend --tail=50
              # No se falla el pipeline aquí porque NeonDB serverless puede tardar en "despertar"
            fi
```

---

## PARTE 6 — Primer despliegue manual

Antes de depender del CI/CD, realiza el primer despliegue manualmente para verificar la configuración completa.

### 6.1 Publicar las imágenes desde tu máquina local

Necesitas un [Personal Access Token (PAT)](https://github.com/settings/tokens) con scope `write:packages`.

```bash
# Autenticarse en ghcr.io
echo "TU_GITHUB_PAT" | docker login ghcr.io -u TU_GITHUB_USER --password-stdin

# ---- FRONTEND (Windows PowerShell o Git Bash) ----
cd C:\Users\johan\Desktop\honeybalance\honeybalance-angular

docker build -t ghcr.io/TU_GITHUB_USER/honeybalance-frontend:latest .
docker push ghcr.io/TU_GITHUB_USER/honeybalance-frontend:latest

# ---- BACKEND ----
cd C:\Users\johan\source\repos\HoneyBack

docker build -t ghcr.io/TU_GITHUB_USER/honeybalance-backend:latest .
docker push ghcr.io/TU_GITHUB_USER/honeybalance-backend:latest
```

### 6.2 Levantar la aplicación en el Droplet

```bash
# Conectarse al Droplet
ssh deploy@TU_IP_DROPLET

cd /opt/honeybalance

# Si las imágenes son privadas, autenticarse en ghcr.io
echo "TU_GITHUB_PAT" | docker login ghcr.io -u TU_GITHUB_USER --password-stdin

# Descargar imágenes y levantar contenedores
docker compose pull
docker compose up -d

# Verificar estado
docker compose ps
```

### 6.3 Verificar el despliegue completo

```bash
# En el Droplet — verificar frontend
curl -I http://localhost:8080
# Esperado: HTTP/1.1 200 OK

# Verificar health del backend (a través del proxy del frontend)
curl http://localhost:8080/health
# Esperado: {"status":"Healthy","checks":{"database":"Healthy",...}}

# Verificar desde internet
curl -I https://tudominio.com
# Esperado: HTTP/2 200

curl https://tudominio.com/api/health
# Esperado: {"status":"Healthy",...}

# Ver logs en tiempo real
docker compose logs -f
```

---

## PARTE 7 — Comandos de operación diaria

### Logs

```bash
cd /opt/honeybalance

# Todos los servicios, en tiempo real
docker compose logs -f

# Solo backend
docker compose logs -f backend

# Solo frontend
docker compose logs -f frontend

# Últimas 100 líneas del backend
docker compose logs --tail=100 backend
```

### Estado y recursos

```bash
# Estado de los contenedores
docker compose ps

# Uso de CPU y RAM en tiempo real
docker stats

# Espacio en disco
df -h
docker system df
```

### Gestión de contenedores

```bash
# Reiniciar un servicio
docker compose restart backend
docker compose restart frontend

# Actualizar manualmente sin esperar CI/CD
cd /opt/honeybalance
docker compose pull && docker compose up -d
docker image prune -f

# Detener todo
docker compose down
```

---

## PARTE 8 — Rollback

Si un despliegue introduce un bug crítico, puedes volver a la versión anterior.

GitHub Actions tagea cada imagen con el SHA del commit (ej: `sha-abc1234`). Para hacer rollback:

```bash
# Ver qué imágenes hay disponibles (localmente en el Droplet)
docker images ghcr.io/TU_GITHUB_USER/honeybalance-backend

# Editar docker-compose.yml para usar el tag anterior
# Cambiar la línea:
#   image: ghcr.io/TU_GITHUB_USER/honeybalance-backend:latest
# Por:
#   image: ghcr.io/TU_GITHUB_USER/honeybalance-backend:sha-COMMIT_ANTERIOR
nano /opt/honeybalance/docker-compose.yml

# Aplicar el rollback
docker compose up -d --no-deps backend

# Verificar
docker compose ps
curl http://localhost:8080/health
```

Una vez solucionado el bug, vuelve a poner `:latest` en el `docker-compose.yml`.

---

## PARTE 9 — Monitoreo básico

### Health check manual

```bash
# Verificar estado completo
curl -s https://tudominio.com/api/health | python3 -m json.tool
```

### Script de monitoreo con reinicio automático

```bash
nano /opt/honeybalance/health-check.sh
```

```bash
#!/bin/bash
# /opt/honeybalance/health-check.sh
# Verificar y reiniciar si es necesario

LOGFILE="/var/log/honeybalance-health.log"
TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')

check() {
  local name=$1
  local url=$2
  local expected_code=$3

  STATUS=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "$url" 2>/dev/null)

  if [ "$STATUS" = "$expected_code" ]; then
    echo "[$TIMESTAMP] OK $name (HTTP $STATUS)" >> "$LOGFILE"
  else
    echo "[$TIMESTAMP] FALLO $name (HTTP $STATUS) — reiniciando contenedores" >> "$LOGFILE"
    cd /opt/honeybalance && docker compose restart
  fi
}

check "Frontend"   "http://localhost:8080"         "200"
check "Backend"    "http://localhost:8080/health"   "200"
```

```bash
chmod +x /opt/honeybalance/health-check.sh

# Ejecutar cada 5 minutos con crontab
crontab -e
# Agregar esta línea al final:
# */5 * * * * /opt/honeybalance/health-check.sh
```

### Limpiar recursos Docker periódicamente

```bash
# Agregar al crontab para limpiar los domingos a las 3am
crontab -e
# Agregar:
# 0 3 * * 0 docker system prune -f >> /var/log/docker-prune.log 2>&1
```

---

## PARTE 10 — Seguridad post-despliegue

### Deshabilitar login como root por SSH

```bash
sudo nano /etc/ssh/sshd_config
```

Asegurarse de que estén estas líneas:

```
PasswordAuthentication no
PermitRootLogin no
PubkeyAuthentication yes
AuthorizedKeysFile .ssh/authorized_keys
```

```bash
sudo systemctl restart sshd
```

### Actualizaciones automáticas de seguridad del OS

```bash
sudo apt install -y unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
# Seleccionar "Yes" en el prompt
```

### Verificar que el .env tiene permisos correctos

```bash
ls -la /opt/honeybalance/.env
# Debe mostrar: -rw------- 1 deploy deploy
```

---

## PARTE 11 — Troubleshooting

### El backend no inicia / queda en "unhealthy"

```bash
# Ver logs completos del backend
docker compose logs backend

# Causas comunes:
# 1. DATABASE_URL incorrecto o NeonDB suspendida (el backend reintenta 5 veces con 10s de espera)
# 2. JWT_KEY no configurada o vacía
# 3. La migración de EF Core falla (ver logs para "Applying migration")

# Verificar variables de entorno del contenedor
docker compose exec backend env | grep -E "(Jwt|Database|Cors|Resend|ASPNETCORE)"

# Detalles del health check
docker inspect honeyback_api | python3 -m json.tool | grep -A 20 '"Health"'
```

### Error de CORS en el navegador

```bash
# Verificar que CORS_ORIGINS en .env tiene el dominio exacto (sin barra final)
# Correcto:   CORS_ORIGINS=https://tudominio.com,https://www.tudominio.com
# Incorrecto: CORS_ORIGINS=https://tudominio.com/

cat /opt/honeybalance/.env | grep CORS

# Aplicar cambios en .env
docker compose up -d backend
```

### Nginx no sirve el sitio (502 Bad Gateway)

```bash
# Verificar que el frontend está corriendo en el puerto 8080
docker compose ps
curl -I http://localhost:8080

# Revisar logs de nginx del host
sudo tail -f /var/log/nginx/error.log
sudo nginx -t
sudo systemctl status nginx
```

### Certificado SSL expirado

```bash
sudo certbot renew
sudo systemctl reload nginx
```

### NeonDB no conecta

```bash
# NeonDB serverless "suspende" la instancia tras 5 min de inactividad
# El backend tiene lógica de retry (5 intentos, 10s entre cada uno) — es normal

# Verificar conectividad desde el Droplet
docker compose exec backend sh -c "curl -s https://console.neon.tech > /dev/null && echo 'OK' || echo 'Sin acceso'"

# Formato correcto del connection string:
# postgresql://USER:PASSWORD@ep-NOMBRE-XXXX.REGION.aws.neon.tech/DBNAME?sslmode=require
```

### Los contenedores se reinician solos (restart loop)

```bash
# Ver por qué está reiniciando
docker compose logs backend --tail=50
docker inspect honeyback_api | python3 -m json.tool | grep -E '"Status"|"ExitCode"'
```

### La imagen no se descarga (pull falla)

```bash
# Error de autenticación con ghcr.io
echo "TU_GITHUB_PAT" | docker login ghcr.io -u TU_GITHUB_USER --password-stdin

# Si la imagen es privada, verificar que el PAT tiene scope 'read:packages'
docker compose pull
```

---

## Checklist de despliegue

Antes de dar el servicio por desplegado, verifica cada ítem:

### Infraestructura
- [ ] Droplet creado (Ubuntu 22.04+ / 24.04, mínimo 2 GB RAM)
- [ ] Usuario `deploy` creado con sudo y llaves SSH
- [ ] Firewall UFW activo (puertos 22, 80, 443)
- [ ] Docker Engine + Docker Compose v2 instalados
- [ ] Usuario `deploy` en el grupo `docker`
- [ ] Nginx instalado y activo
- [ ] Certbot instalado

### DNS y SSL
- [x] Registro DNS tipo A apuntando al Droplet — **ya configurado**
- [x] Certificado SSL obtenido con Certbot — **ya configurado**
- [ ] Nginx actualizado con la configuración de la PARTE 4 (proxy al puerto 8080)
- [ ] `https://tudominio.com` sigue respondiendo tras el cambio de nginx
- [ ] `sudo certbot renew --dry-run` pasa sin errores

### Configuración de la app
- [ ] `/opt/honeybalance/docker-compose.yml` creado (con tu GitHub user)
- [ ] `/opt/honeybalance/.env` creado con todos los valores reales
- [ ] Permisos del `.env` son `600` (`-rw-------`)
- [ ] `JWT_KEY` generada con `openssl rand -base64 64`
- [ ] `DATABASE_URL` correcto y NeonDB accesible

### Primer despliegue
- [ ] Imágenes publicadas en `ghcr.io`
- [ ] `docker compose up -d` ejecutado sin errores
- [ ] `docker compose ps` muestra ambos contenedores `Up` y `healthy`
- [ ] `curl http://localhost:8080` devuelve HTTP 200
- [ ] `curl http://localhost:8080/health` devuelve `{"status":"Healthy"}`
- [ ] `curl https://tudominio.com` devuelve HTTP 200
- [ ] Login en la app funciona correctamente
- [ ] Transacciones y datos se cargan correctamente

### CI/CD
- [ ] Llave SSH de GitHub Actions agregada a `~/.ssh/authorized_keys` en el Droplet
- [ ] Secrets `DO_HOST`, `DO_USER`, `DO_SSH_KEY` configurados en ambos repos de GitHub
- [ ] Workflow `deploy.yml` creado en el repo del frontend
- [ ] Workflow `deploy.yml` creado en el repo del backend
- [ ] Push de prueba a `main` activa el pipeline
- [ ] Pipeline completa sin errores (build → push → deploy → verify)

### Seguridad
- [ ] Login por contraseña SSH deshabilitado (`PasswordAuthentication no`)
- [ ] Login como root SSH deshabilitado (`PermitRootLogin no`)
- [ ] Fail2Ban activo
- [ ] Actualizaciones automáticas de seguridad del OS activadas
- [ ] `certbot.timer` activo (renovación automática SSL)
