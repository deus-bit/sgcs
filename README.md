# SGCS

Base de un proyecto de gestión de gimnasios con Next.js, TypeScript y PostgreSQL.

## Arranque local

Con Docker Compose y las imágenes locales `node:26.11.1-bookworm` y `postgres:15`, ejecuta:

```sh
docker compose up --build
```

Abre [localhost:3000](http://localhost:3000). El contenedor web aplica las migraciones al arrancar. La base de datos se guarda en el volumen `postgres_data`.

Para crear un gimnasio de prueba y las cuentas `admin@sgcs.test` y `socio@sgcs.test`, ejecuta una vez:

```sh
docker compose exec web npm run db:seed
```

El comando imprime una contraseña aleatoria por cada cuenta creada. Usa esas contraseñas en el formulario de acceso. El administrador puede ver los socios de su gimnasio desde el panel.

## Desarrollo con Node.js

Usa Node.js 22.9 o superior. Copia `.env.example` a `.env` y ejecuta estos comandos:

```sh
docker compose up -d --wait db
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

`lib/db.ts` ofrece un pool para las consultas desde el servidor. Los valores de `.env.example` corresponden a la base de desarrollo local.
