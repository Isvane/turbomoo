import fp from 'fastify-plugin'
import postgres from '@fastify/postgres'

async function dbConnector(fastify, options) {
  fastify.register(postgres, {
    connectionString: process.env.DATABASE_URL
  })
}

export default fp(dbConnector)
