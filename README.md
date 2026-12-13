# HoneyBalance

Aplicación web de finanzas personales y de pequeños negocios pensada para Colombia. Este repositorio contiene el frontend en Angular (carpeta `honeybalance-angular/`). La API y el servicio de analíticas están en [HoneyBack](https://github.com/JohanHGJ/HoneyBack).

Sitio: https://honeybalance.online

## Qué puede hacer

**Finanzas personales**

- Transacciones: registro de ingresos y gastos con categoría y fecha, filtros y resumen del mes.
- Escanear factura: desde Mis Gastos se toma una foto de la factura o el tiquete, o se elige la captura de un comprobante de billetera, banco o datáfono, y el formulario se abre con comercio o destinatario, monto, fecha y categoría sugerida para confirmar. La foto se lee en el propio dispositivo: no se envía a ningún servidor ni se guarda.
- Metas de ahorro: objetivo, fecha límite y seguimiento del avance.
- Entornos personales: calculadoras de presupuesto, ahorro por meta, deudas, gastos hormiga, fondo de emergencia y suscripciones, con historial y exportación a PDF.
- Panel personal con el resumen del mes y el flujo de dinero.
- Configuración: tema claro u oscuro, moneda, formato de fecha, cambio de contraseña, sesiones abiertas y eliminación de la cuenta.

**Aplicación instalable**

El sitio es una PWA: se puede instalar en el teléfono desde el navegador y abre sin conexión.

- Instalar en Android (Chrome): menú de tres puntos, "Instalar aplicación".
- Instalar en iPhone (Safari): botón de compartir, "Agregar a inicio".
- Sin conexión se muestran los últimos datos del área personal que se cargaron con conexión (movimientos, metas, entornos y configuración), con una antigüedad máxima de siete días.
- Un gasto creado sin conexión queda como pendiente en el dispositivo y se envía solo al volver la conexión. Editar y eliminar requieren conexión.
- El escáner funciona sin conexión una vez usado con conexión.
- En Android, con la aplicación instalada, un comprobante se puede enviar desde Nequi, la app del banco o la galería: "Compartir", "HoneyBalance". Se abre Mis Gastos con el gasto leído para confirmarlo; la imagen no sale del teléfono.
- Cuando hay una versión nueva ya descargada aparece el aviso "Versión nueva · Actualizar"; al tocarlo la aplicación se recarga con ella. Sin tocarlo, la versión nueva entra la siguiente vez que se abre.
- Empresa y Administración requieren conexión.

**Empresa**

Contabilidad básica de un negocio, separada de las finanzas personales del mismo usuario:

- Cuentas con saldo, ingresos (cobrados, pendientes o cancelados) y gastos por categoría.
- Facturación con numeración consecutiva; registrar el cobro crea el ingreso y acredita la cuenta.
- Flujo de caja, reportes y datos del negocio con su formato de moneda.
- Calculadoras de cotización, crédito, flujo de caja, liquidación y nómina. Son herramientas de cálculo: no guardan datos.

Los datos de Empresa se guardan en la API. El navegador conserva una copia por usuario solo para mostrar la pantalla de inmediato; lo que vale es lo que responde el servidor. Si un navegador tenía datos de Empresa de antes de que existiera la API, se suben una única vez al entrar al módulo.

**Administración**

Usuarios, roles, mensajes de contacto y analíticas de uso, visibles solo para administradores.

## Estructura

```
honeybalance-angular/src/app/
  core/       servicios compartidos, guards, interceptor de autenticación
  features/   una carpeta por módulo: home, dashboard, transacciones, metas,
              entornos-personales, empresa, settings, onboarding, admin
  layout/     cabecera y ventanas de inicio de sesión, registro y contacto
  shared/     componentes y utilidades reutilizables
```

Angular 20 con componentes independientes, señales y detección de cambios `OnPush`. Las rutas se cargan bajo demanda.

## Desarrollo

Requiere Node 22.

```bash
cd honeybalance-angular
npm ci
npm start
```

La aplicación queda en `http://localhost:4200` y espera la API en `http://localhost:5291/api` (ver `src/environments/environment.ts`).

| Comando | Qué hace |
|---|---|
| `npm start` | Servidor de desarrollo |
| `npm test` | Pruebas unitarias en Chrome sin interfaz |
| `npm run build:static` | Build de producción en `dist/honeybalance-angular/browser` |

Las pruebas y el build de producción corren en GitHub Actions en cada push a `main`.

El service worker solo se activa en el build de producción, y el navegador solo lo registra en `https` o en `localhost`. El motor de OCR (tesseract.js con el idioma español) y el lector de QR se copian de `node_modules` a `ocr/` durante el build; ver `assets` en `angular.json`.

## Despliegue

El sitio es estático y está en Render (plan gratuito). Cada push a `main` vuelve a desplegar.

| Ajuste de Render | Valor |
|---|---|
| Directorio raíz | `honeybalance-angular` |
| Comando de build | `npm ci && npm run build:static` |
| Directorio publicado | `dist/honeybalance-angular/browser` |
| `NODE_VERSION` | `22` |

Reglas de reescritura, en este orden:

| Origen | Destino |
|---|---|
| `/api/*` | servicio `honeyback-api` |
| `/analytics/*` | servicio `honeybalance-analytics` |
| `/*` | `/index.html` |

La cabecera `Cross-Origin-Opener-Policy: same-origin-allow-popups` es necesaria para el inicio de sesión con Google.

El frontend no guarda secretos. Las claves públicas (sitio de reCAPTCHA e identificador de cliente de Google) están en `src/environments/`.

## Licencia

Todos los derechos reservados. El repositorio es público como muestra de trabajo: se puede leer el código, pero no usarlo, copiarlo, modificarlo ni distribuirlo sin permiso escrito del autor. Ver [LICENSE](LICENSE).
