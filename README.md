# FAM Club

App: https://famclub-nu.vercel.app

App del club: cada miembro registra sus entrenamientos (foto suya + foto del reloj), el tablero semanal muestra quién cumplió, el pozo suma las multas y llegan notificaciones al celular.

- **Frontend:** `index.html` + `app.js` (web instalable, sin compilación).
- **Datos, cuentas y fotos:** Firebase, proyecto `famclub-3d808` (plan gratuito Spark). Las fotos se guardan comprimidas en Firestore.
- **Hosting y notificaciones:** Vercel (plan gratuito) con `api/notify.js` y `api/cron.js`.

## Puesta en marcha

### 1. Firebase (proyecto famclub-3d808)
1. Authentication: proveedores **Google** y **Correo/contraseña** activados.
2. Firestore (São Paulo): pega `firestore.rules` en **Reglas** y publica.
3. Authentication → Settings → **Authorized domains**: agrega el dominio de Vercel (por ejemplo `famclub.vercel.app`).

### 2. Vercel
1. **Add New → Project** → repositorio `code-proyectos` → rama **famclub** (en Settings → Git, déjala como *Production Branch*).
2. Framework: Other, sin comando de build.
3. Variables de entorno:
   | Nombre | Valor |
   |---|---|
   | `VAPID_PRIVATE` | clave privada de notificaciones (archivo aparte, no está en el repo) |
   | `CRON_SECRET` | cualquier texto largo inventado |
   | `FIREBASE_SERVICE_ACCOUNT` | opcional: JSON de una cuenta de servicio, para los avisos del sábado y del lunes |

### 3. Primer uso
1. Entra a la app, inicia sesión y toca **Configurar el club (administrador)**: crea los ajustes y los 6 miembros con su deuda anterior.
2. Toca tu nombre en **¿Quién eres?** y luego **Activar notificaciones**.
3. Comparte el enlace. En iPhone: Safari → Compartir → **Agregar a inicio** y abrir desde el ícono para recibir notificaciones.

## Notificaciones
- Cuando alguien registra un entrenamiento: a todos los demás.
- Visto bueno: a quien lo recibe.
- Sábado 10:00 (Lima): a quien le faltan entrenamientos (requiere `FIREBASE_SERVICE_ACCOUNT`).
- Lunes 9:00 (Lima): resumen de la semana cerrada y multas (requiere `FIREBASE_SERVICE_ACCOUNT`).
