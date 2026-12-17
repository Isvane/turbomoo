export const userSchema = {
  $id: 'userSchema',
  type: 'object',
  required: ['username', 'email'],
  properties: {
    id: { type: 'string', format: 'uuid' },
    username: { type: 'string', minLength: 3 },
    gender: { type: 'string', enum: ['male', 'female', 'non-binary'] },
    age: { type: 'number', minimum: 1 },
    email: { type: 'string', format: 'email' }
  },
  additionalProperties: false
}
