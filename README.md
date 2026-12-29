# FAM Club

App del club: cada miembro registra sus entrenamientos (foto suya + foto del reloj), el tablero semanal muestra quién cumplió, el pozo suma las multas y llegan notificaciones al celular.

- **Frontend:** `index.html` + `app.js` (web instalable, sin compilación).
- **Datos, cuentas y fotos:** Supabase (plan gratuito).
- **Hosting y notificaciones:** Vercel (plan gratuito) con `api/notify.js` y `api/cron.js`.

## Puesta en marcha

### 1. Supabase
1. Crea un proyecto en supabase.com (región São Paulo).
2. **SQL Editor → New query**: pega todo `supabase/schema.sql` y pulsa **Run**.
3. **Authentication → Sign In / Providers → Email**: desactiva **Confirm email** para que cada uno entre apenas crea su cuenta.
4. **Project Settings → API**: copia el **Project URL** y la clave **anon public** en `config.js`.

### 2. Vercel
1. En vercel.com: **Add New → Project** → importa el repositorio `code-proyectos` → rama **famclub**.
2. **Framework Preset:** Other. Sin comando de build.
3. **Environment Variables:**
   | Nombre | Valor |
   |---|---|
   | `SUPABASE_URL` | el Project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | la clave **service_role** (secreta, solo aquí) |
   | `VAPID_PRIVATE` | la clave privada de notificaciones (archivo aparte, no está en el repo) |
   | `CRON_SECRET` | cualquier texto largo inventado |
4. **Deploy.** En **Settings → Git**, deja **famclub** como *Production Branch*.

### 3. Primer uso
1. Entra a la dirección de Vercel, crea tu cuenta y toca **Soy el administrador** (solo funciona la primera vez).
2. Toca tu nombre en **¿Quién eres?** y luego **Activar notificaciones**.
3. Comparte el enlace con el grupo. En iPhone: Safari → Compartir → **Agregar a inicio**, y abrir desde el ícono para recibir notificaciones.

## Notificaciones
- Cuando alguien registra un entrenamiento: a todos los demás.
- Visto bueno: a quien lo recibe.
- Sábado 10:00 (Lima): a quien le faltan entrenamientos.
- Lunes 9:00 (Lima): resumen de la semana cerrada y multas.
