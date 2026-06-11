# CI/CD — HoneyBalance con GitHub Actions

Cada vez que haces `git push` a la rama `main` en cualquiera de los dos repositorios,
GitHub Actions construye la imagen Docker, la publica en `ghcr.io` y la despliega
automáticamente en el Droplet de Digital Ocean.

---

## Repositorios involucrados

| Servicio | Repositorio GitHub | Imagen generada |
|---|---|---|
| Frontend (Angular) | `JohanJHG/honeybalance-angular` | `ghcr.io/johanjhg/honeybalance-frontend` |
| Backend (.NET 8) | `JohanJHG/HoneyBack` | `ghcr.io/johanjhg/honeybalance-backend` |

---

## Flujo completo

```
git push origin main
        │
        ▼
GitHub Actions Runner (ubuntu-latest)
  Job 1 — build-and-push
  ├── Checkout del código
  ├── Login a ghcr.io con GITHUB_TOKEN (automático, sin config extra)
  ├── docker build  (Angular en Node 22 / dotnet publish en SDK 8)
  └── docker push → ghcr.io/johanjhg/honeybalance-{frontend|backend}:latest
                                            también tagea con sha-XXXXXXX
        │
        ▼ (solo si build-and-push fue exitoso)
  Job 2 — deploy  [environment: production]
  ├── SSH al Droplet (167.X.X.X) como usuario deploy
  ├── cd /opt/honeybalance
  ├── docker compose pull {frontend|backend}
  ├── docker compose up -d --no-deps {frontend|backend}
  └── docker image prune -f
        │
        ▼
  Job 3 — verificación
  └── curl http://localhost:8080  →  HTTP 200 ✅
```

> Cada repo despliega **solo su servicio**. Un push al frontend no toca el backend y viceversa.

---

## PARTE 1 — Configuración inicial (única vez por repo)

### 1.1 Secrets de GitHub

Los secrets son las credenciales que el workflow necesita para conectarse al Droplet.
Se configuran **por separado en cada repositorio**.

**Ruta:** GitHub → repositorio → Settings → Secrets and variables → Actions → New repository secret

#### En `JohanJHG/honeybalance-angular`

| Secret | Valor |
|---|---|
| `DO_HOST` | IP de tu Droplet |
| `DO_USER` | `deploy` |
| `DO_SSH_KEY` | Contenido completo de `~/.ssh/github_actions_honeybalance` (llave privada) |

#### En `JohanJHG/HoneyBack`

| Secret | Valor |
|---|---|
| `DO_HOST` | IP de tu Droplet |
| `DO_USER` | `deploy` |
| `DO_SSH_KEY` | Misma llave privada |

> El `GITHUB_TOKEN` para publicar en `ghcr.io` lo genera GitHub automáticamente —
> no tienes que crear ese secret manualmente.

### 1.2 Environment `production`

El job de deploy referencia `environment: production`. Si ese environment no existe,
el pipeline queda en pausa esperando aprobación.

**Ruta:** GitHub → repositorio → Settings → Environments → New environment

- Nombre: `production`
- Sin reglas de protección ni variables adicionales (dejar vacío y guardar)

Repite esto en **ambos repositorios**.

### 1.3 Llave SSH para el Droplet

Si aún no generaste la llave dedicada para CI/CD, hazlo desde tu máquina local:

```bash
# En PowerShell o Git Bash
ssh-keygen -t ed25519 -C "github-actions-honeybalance" `
  -f ~/.ssh/github_actions_honeybalance -N ""

# Llave PÚBLICA → agregar al Droplet
cat ~/.ssh/github_actions_honeybalance.pub

# Llave PRIVADA → pegar en DO_SSH_KEY de GitHub
cat ~/.ssh/github_actions_honeybalance
```

Agregar la llave pública al Droplet:

```bash
# En el Droplet como deploy
echo "CONTENIDO_DE_LA_LLAVE_PUBLICA" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

---

## PARTE 2 — Archivos de workflow

Los workflows ya están creados en ambos repositorios.
Esta sección explica qué hace cada parte por si necesitas modificarlos.

### Frontend — `.github/workflows/deploy.yml`
### (repositorio `honeybalance-angular`)

```yaml
on:
  push:
    branches: [ main ]       # ← rama que dispara el deploy
  workflow_dispatch:         # ← permite ejecutarlo manualmente desde GitHub
```

**Para cambiar la rama de deploy:**
```yaml
on:
  push:
    branches: [ main ]       # cambia "main" por la rama que quieras
```

---

### Backend — `.github/workflows/deploy.yml`
### (repositorio `HoneyBack`)

Mismo comportamiento, distinto servicio. Un push a `main` en `HoneyBack`
reconstruye y redeploya **solo** el contenedor `honeyback_api` sin tocar el frontend.

---

## PARTE 3 — Cómo funciona cada push

### Caso 1: cambio solo en el frontend

```bash
# En tu máquina local, dentro de honeybalance-angular
git add .
git commit -m "feat: nuevo componente de dashboard"
git push origin main
```

GitHub Actions construye `honeybalance-frontend:latest`, la sube a ghcr.io
y reinicia solo el contenedor `honeybalance_frontend` en el Droplet.
El backend `honeyback_api` **no se toca**.

---

### Caso 2: cambio solo en el backend

```bash
# En tu máquina local, dentro de HoneyBack
git add .
git commit -m "fix: corrección en endpoint de transacciones"
git push origin main
```

GitHub Actions construye `honeybalance-backend:latest` y reinicia solo
el contenedor `honeyback_api`. El frontend **no se toca**.

---

### Caso 3: cambios en ambos

Haz push a cada repositorio por separado. Los dos pipelines corren en paralelo
de forma independiente.

---

## PARTE 4 — Ver el estado del pipeline

### Desde GitHub

1. Ve al repositorio en GitHub
2. Haz clic en la pestaña **Actions**
3. Verás el último workflow con su estado:
   - 🟡 Amarillo — en progreso
   - ✅ Verde — exitoso
   - ❌ Rojo — falló

Para ver logs detallados, haz clic en el workflow → clic en el job → clic en cada paso.

### Desde el Droplet

```bash
# Estado de los contenedores
docker compose -f /opt/honeybalance/docker-compose.yml ps

# Logs del backend en tiempo real
docker compose -f /opt/honeybalance/docker-compose.yml logs -f backend

# Logs del frontend en tiempo real
docker compose -f /opt/honeybalance/docker-compose.yml logs -f frontend
```

---

## PARTE 5 — Ejecutar el deploy manualmente

Si necesitas redesplegar sin hacer un commit, puedes disparar el workflow manualmente:

1. GitHub → repositorio → pestaña **Actions**
2. Selecciona el workflow **Build & Deploy Frontend** (o Backend)
3. Clic en **Run workflow** → selecciona la rama `main` → **Run workflow**

---

## PARTE 6 — Rollback a una versión anterior

Cada imagen queda tageada con el SHA del commit además de `latest`.

```
ghcr.io/johanjhg/honeybalance-backend:latest
ghcr.io/johanjhg/honeybalance-backend:sha-a1b2c3d
```

Para volver a una versión anterior:

```bash
# En el Droplet
nano /opt/honeybalance/docker-compose.yml

# Cambiar la línea del servicio que quieres revertir:
# Antes: image: ghcr.io/johanjhg/honeybalance-backend:latest
# Después: image: ghcr.io/johanjhg/honeybalance-backend:sha-COMMIT_ANTERIOR

# Aplicar
cd /opt/honeybalance
docker compose up -d --no-deps backend
```

El SHA del commit lo encuentras en GitHub → repositorio → pestaña **Actions**
→ el workflow del deploy → el nombre del workflow incluye el SHA.

O desde git:

```bash
git log --oneline -10
```

---

## PARTE 7 — Troubleshooting del pipeline

### El pipeline falla en el job `deploy` con error de SSH

Verifica que la llave pública esté en el Droplet:
```bash
cat ~/.ssh/authorized_keys
```
Y que el secret `DO_SSH_KEY` en GitHub contenga la llave privada completa
(incluyendo `-----BEGIN OPENSSH PRIVATE KEY-----`).

### El pipeline falla en `build-and-push` con error de permisos en ghcr.io

Verifica que el environment `production` exista en el repositorio
(Settings → Environments) y que el workflow tenga:
```yaml
permissions:
  contents: read
  packages: write
```

### El contenedor arranca pero el health check falla

```bash
# Ver por qué falla el backend
docker compose -f /opt/honeybalance/docker-compose.yml logs backend --tail=50

# Causa más común: variables en .env vacías o con formato incorrecto
cat /opt/honeybalance/.env
```

### El pipeline termina en verde pero el sitio no actualizó

El caché del navegador puede estar sirviendo la versión anterior.
Los assets de Angular tienen hash en el nombre del archivo, así que un hard refresh
(`Ctrl + Shift + R`) debe mostrar la versión nueva.

---

## Resumen de archivos relevantes

| Archivo | Ubicación | Propósito |
|---|---|---|
| Workflow frontend | `honeybalance-angular/.github/workflows/deploy.yml` | CI/CD del frontend |
| Workflow backend | `HoneyBack/.github/workflows/deploy.yml` | CI/CD del backend |
| Docker Compose | `/opt/honeybalance/docker-compose.yml` (Droplet) | Orquestación de contenedores |
| Variables de entorno | `/opt/honeybalance/.env` (Droplet) | Secretos de producción |
