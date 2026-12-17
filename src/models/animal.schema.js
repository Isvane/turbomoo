export const animalSchema = {
  $id: 'animalSchema',
  type: 'object',
  required: ['species', 'gender', 'age', 'price', 'seller_username'],
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string', minLength: 3 },
    species: { type: 'string', enum: ['cow', 'sheep', 'duck', 'chicken', 'pig', 'horse'] },
    gender: { type: 'string', enum: ['male', 'female'] },
    age: { type: 'number', minimum: 0 },
    price: { type: 'number', minimum: 0 },
    seller_username: { type: 'string', minLength: 3}
  },
  additionalProperties: false
}
