import Fastify from 'fastify'
import dbConnector from './plugins/db.js'
import { animalSchema } from './models/animal.schema.js'

const fastify = Fastify({
  logger: true
})

fastify.register(dbConnector)
fastify.addSchema(animalSchema)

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

fastify.post('/sell', {
  schema: {
    body: { $ref: 'animalSchema' },
    response: { 201: { $ref: 'animalSchema' }}
  }
}, async (request, reply) => {
  const { name, species, gender, age, price } = request.body
  const id = crypto.randomUUID()

  const result = await fastify.pg.query(
    `INSERT INTO animals (id,name,species,gender,age,price)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, name, species, gender, age, price`,
    [id, name, species, gender, age, price]
  )

  return reply.code(201).send(result.rows[0])
})

fastify.post('/buy/:id', {
  schema: {
    params: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', format: 'uuid' }
      }
    },
    response: { 200: { $ref: 'animalSchema' }}
  }
}, async (request, reply) => {
  const { id } = request.params
  const result = await fastify.pg.query(
    `DELETE FROM animals
     WHERE id = $1
     RETURNING id, name, species, gender, age, price`,
    [id]
  )

  return reply.code(200).send(result.rows[0])
})

fastify.get('/list', {
  schema: {
    queryString: {
      type: 'object',
      properties: {
        species: { type: 'string' },
        gender: { type: 'string' },
        age: { type: 'integer' },
        maxPrice: { type: 'number' }
      }
    },
    response: {
      200: {
        type: 'array',
        items: { $ref: 'animalSchema' }
      }
    }
  }
}, async (request, reply) => {
  const { species, gender, age, maxPrice } = request.query

  const conditions = []
  const values = []

  if (species) {
    values.push(species)
    conditions.push(`species = $${values.length}`)
  }

  if (gender) {
    values.push(gender)
    conditions.push(`gender = $${values.length}`)
  }

  if (age !== undefined) {
    values.push(age)
    conditions.push(`age $${values.length}`)
  }

  if (maxPrice !== undefined) {
      values.push(maxPrice)
      conditions.push(`price <= $${values.length}`)
    }

  const whereClause = conditions.length > 0
    ? `WHERE ${conditions.join(' AND ')}`
    : ''

  const result = await fastify.pg.query(
    `SELECT id, name, species, gender, age, price FROM animals ${whereClause}`,
    values
  )

  return reply.code(200).send(result.rows)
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
