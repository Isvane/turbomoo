# turbomoo

REST API built with Fastify and PostgreSQL for listing, buying, and selling farm animals.

## Overview

- **API Server (`src/server.js`)**: Exposes REST routes (`GET /`, `GET /health`, `GET /list`, `POST /sell`, `POST /buy/:id`), generating record IDs with `crypto.randomUUID()` and returning `503` if the database health check (`SELECT 1`) fails.
- **Schema Validation (`src/models/animal.schema.js`)**: Registers a shared Fastify JSON Schema (`animalSchema`) to validate request bodies and responses, enforcing allowed `species` (`cow`, `sheep`, `duck`, `chicken`, `pig`, `horse`), `gender` (`male`, `female`), non-negative `age` and `price`, and `additionalProperties: false`.
- **Database Plugin (`src/plugins/db.js`)**: Wraps `@fastify/postgres` with `fastify-plugin` so `fastify.pg` is shared across the application via `DATABASE_URL`.
- **Migration Runner (`src/migrate.js`)**: Connects with `pg` and applies SQL migration files from `src/migrations/` to the `public` schema using `postgrator`.
- **Configuration & Local DB (`package.json`, `compose.yaml`)**: Runs PostgreSQL 18 in Docker with a persistent `pgdata` volume and loads environment variables from `.env` via Node's native `--env-file=.env` flag.

## Quick Start

```bash
# Start PostgreSQL 18 via Docker Compose
docker compose up -d

# Configure your environment file
echo "DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres" > .env

# Install dependencies
npm install

# Run database migrations
npm run migrate

# Start the Fastify server
npm start
```

Test the endpoints with `curl`:

```bash
# Check server and database health
curl -i http://127.0.0.1:3000/
curl -i http://127.0.0.1:3000/health

# List an animal for sale (returns 201 Created with generated UUID)
curl -i -X POST http://127.0.0.1:3000/sell \
  -H "Content-Type: application/json" \
  -d '{"name":"Bessie","species":"cow","gender":"female","age":3,"price":1200}'

# View all available animals
curl -i http://127.0.0.1:3000/list

# Buy an animal by UUID (deletes and returns the record)
curl -i -X POST http://127.0.0.1:3000/buy/
```
