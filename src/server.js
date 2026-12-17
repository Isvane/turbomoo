import Fastify from 'fastify'
import dbConnector from './plugins/db.js'
import { animalSchema } from './models/animal.schema.js'
import { userSchema } from './models/user.schema.js'

const fastify = Fastify({
  logger: true
})

fastify.register(dbConnector)
fastify.addSchema(animalSchema)
fastify.addSchema(userSchema)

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

fastify.post('/users', {
  schema: {
    body: { $ref: 'userSchema' },
    response: { 201: { $ref: 'userSchema' } }
  }
}, async (request, reply) => {
  const { username, gender, age, email } = request.body

  try {
    const result = await fastify.pg.query(
      `INSERT INTO users (username, gender, age, email)
      VALUES ($1, $2, $3, $4)
      RETURNING id, username, gender, age, email`,
      [username, gender ?? null, age ?? null, email]
    )
    return reply.code(201).send(result.rows[0])
  } catch (err) {
    if (err.code === '23505') {
      return reply.code(409).send({ message: 'Username or email already exists' })
    }
    throw err
  }
})

fastify.get('/users/:username', {
  schema: {
    params: {
      type: 'object',
      required: ['username'],
      properties: { username: { type: 'string', minLength: 3 } }
    },
    response: {
      200: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          username: { type: 'string' },
          gender: { type: ['string', 'null'] },
          age: { type: ['number', 'null'] },
          email: { type: 'string' },
          listings: {
            type: 'array',
            items: { $ref: 'animalSchema' }
          }
        }
      }
    }
  }
}, async (request, reply) => {
  const { username } = request.params

  const userRes = await fastify.pg.query(
    'SELECT id, username, gender, age, email FROM users WHERE username = $1',
    [username]
  )
  if (userRes.rowCount === 0) {
    return reply.code(404).send({ message: 'User not found' })
  }

  const animalsRes = await fastify.pg.query(
    `SELECT id, name, species, gender, age, price, seller_username
     FROM animals
     WHERE seller_username = $1`,
    [username]
  )

  return {
    ...userRes.rows[0],
    listings: animalsRes.rows
  }
})

fastify.post('/sell', {
  schema: {
    body: { $ref: 'animalSchema' },
    response: { 201: { $ref: 'animalSchema' } }
  }
}, async (request, reply) => {
  const { name, species, gender, age, price, seller_username } = request.body
  const id = crypto.randomUUID()

  try {
    const result = await fastify.pg.query(
      `INSERT INTO animals (id, name, species, gender, age, price, seller_username)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, species, gender, age, price, seller_username`,
      [id, name ?? null, species, gender, age, price, seller_username]
    )
    return reply.code(201).send(result.rows[0])
  } catch (err) {
    if (err.code === '23503') {
      return reply.code(404).send({ message: `Seller '${seller_username}' does not exist` })
    }
    throw err
  }
})

fastify.post('/buy/:id', {
  schema: {
    params: {
      type: 'object',
      required: ['id'],
      properties: { id: { type: 'string', format: 'uuid' } }
    },
    body: {
      type: 'object',
      required: ['buyer_username'],
      properties: { buyer_username: { type: 'string', minLength: 3 } },
      additionalProperties: false
    },
    response: { 200: { $ref: 'animalSchema' } }
  }
}, async (request, reply) => {
  const { id } = request.params
  const { buyer_username } = request.body

  const result = await fastify.pg.query(
    `DELETE FROM animals
     WHERE id = $1 AND seller_username != $2
     RETURNING id, name, species, gender, age, price, seller_username`,
    [id, buyer_username]
  )

  if (result.rowCount === 0) {
    return reply.code(400).send({ message: 'Animal not found or you cannot buy your own listing' })
  }

  return reply.code(200).send(result.rows[0])
})

fastify.get('/list', {
  schema: {
    querystring: {
      type: 'object',
      properties: {
        species: { type: 'string' },
        gender: { type: 'string' },
        age: { type: 'integer' },
        maxPrice: { type: 'number' },
        seller: { type: 'string' }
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
  const { species, gender, age, maxPrice, seller } = request.query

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
    conditions.push(`age = $${values.length}`)
  }

  if (maxPrice !== undefined) {
    values.push(maxPrice)
    conditions.push(`price <= $${values.length}`)
  }

  if (seller) {
    values.push(seller)
    conditions.push(`seller_username = $${values.length}`)
  }

  const whereClause = conditions.length > 0
    ? `WHERE ${conditions.join(' AND ')}`
    : ''

  const result = await fastify.pg.query(
    `SELECT id, name, species, gender, age, price, seller_username
     FROM animals ${whereClause}`,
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
