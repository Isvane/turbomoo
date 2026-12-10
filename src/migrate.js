import pg from 'pg'
import Postgrator from 'postgrator'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

async function migrate() {
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL
  })

  try {
    await client.connect()

    const postgrator = new Postgrator({
      migrationPattern: path.join(__dirname, 'migrations/*'),
      driver: 'pg',
      database: 'postgres',
      schemaTable: 'migrations',
      currentSchema: 'public',
      execQuery: (query) => client.query(query),
    })

    const result = await postgrator.migrate()

    if (result.length === 0) {
      console.log('No migrations run for schema "public". Already at the latest one')
    }

    console.log('Migration done.')
    process.exitCode = 0
  } catch (err) {
    console.error(err)
    process.exitCode = 1
  }

  await client.end()
}

migrate()
