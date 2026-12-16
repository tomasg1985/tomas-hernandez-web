# Neon para likes y calificaciones

La web conserva la misma API (`api/project-feedback.js`) y el mismo formato de respuesta. Vercel ejecuta la función y se conecta a Neon con `@neondatabase/serverless`; la cadena de conexión solo se usa en el servidor.

## Configuración

1. Creá un proyecto en Neon y copiá la cadena de conexión PostgreSQL. Para Vercel, usá la cadena pooled que ofrece Neon.
2. En Neon, abrí **SQL Editor** y ejecutá [`project-feedback.sql`](project-feedback.sql).
3. En Vercel, abrí **Settings → Environment Variables** y configurá `DATABASE_URL` con la cadena de conexión. Aplicala a Production, Preview y Development según corresponda. No la agregues al JavaScript del navegador ni al repositorio.
4. Volvé a desplegar y probá la lectura, un like, quitarlo y una calificación en los portfolios web y de diseño.

## Migración de datos desde Supabase

La API y el esquema nuevos no copian datos por sí solos. Antes de retirar el proyecto de Supabase:

1. Creá las tablas en Neon con el SQL anterior.
2. Exportá los datos de `public.project_ratings` y `public.project_likes` desde Supabase. Si tenés `pg_dump` y `psql`, podés transferirlos directamente después de configurar temporalmente ambas cadenas como variables de entorno locales:

   ```powershell
   pg_dump --data-only --column-inserts --table=public.project_ratings --table=public.project_likes "$env:SUPABASE_DB_URL" | psql "$env:DATABASE_URL"
   ```

   También podés exportar ambas tablas a CSV e importarlas en las tablas homónimas de Neon, respetando sus columnas.
3. Configurá `DATABASE_URL` en Vercel y desplegá. Verificá en el sitio que se mantienen los conteos, el estado del visitante y las calificaciones.
4. Solo después de validar la nueva persistencia, quitá las variables anteriores de Supabase de Vercel y, si ya no las necesitás, eliminá el proyecto de Supabase.

Si no necesitás conservar los datos, podés omitir la exportación; los datos de `localStorage` del navegador son independientes y no se importan a Neon.

Las calificaciones y los likes de proyectos se guardan en Neon. Los likes individuales de la galería continúan en `localStorage` y no se modifican con esta migración.
