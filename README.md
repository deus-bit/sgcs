# SGCS

Base de un proyecto de gestión de gimnasios con Next.js, TypeScript y PostgreSQL.

## Arranque local

Con Docker Compose y las imágenes locales `node:26.11.1-bookworm` y `postgres:15`, ejecuta:

```sh
docker compose up --build
```

Abre [localhost:3000](http://localhost:3000). La base de datos se guarda en el volumen `postgres_data`.

## Desarrollo con Node.js

Usa Node.js 20.9 o superior. Copia `.env.example` a `.env` y ejecuta estos comandos:

```sh
docker compose up -d db
npm ci
npm run dev
```

`lib/db.ts` ofrece un pool para las consultas desde el servidor. Los valores de `.env.example` corresponden a la base de desarrollo local.
