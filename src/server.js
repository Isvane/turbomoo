import Fastify from 'fastify'
import dbConnector from './plugins/db.js'

const fastify = Fastify({
  logger: true
})

fastify.register(dbConnector)

fastify.get('/', async (request, reply) => {
  return { hello: 'mooo!' }
})

fastify.get('/health', async (request, reply) => {
  try {
    await fastify.pg.query('SELECT 1')
    return { status: 'ok' }
  } catch (err) {
    request.log.error(err, 'DB health check failed')
    return reply.code(503).send({ status: 'error' })
  }
})

const start = async () => {
  try {
    await fastify.listen({ port: 3000 })
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
}

start()
