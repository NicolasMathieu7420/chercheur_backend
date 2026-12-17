/**
 * @jest-environment node
 */
require('dotenv').config();
const request = require('supertest');
const app = require('./app');

// pour ne pas que le test passe par la connexion mongoose
jest.mock('./models/connection', () => jest.fn().mockResolvedValue());

describe('GET /keys/nasaAPOD', () => {
  it('returns result: true and a 40-character key string', async () => {
    const res = await request(app).get('/keys/nasaAPOD');

    expect(res.statusCode).toBe(200);
    expect(res.body.result).toBe(true);
    expect(typeof res.body.key).toBe('string');
    expect(res.body.key).toHaveLength(40);
  });
});

describe('GET /keys/moon', () => {
  it('returns result: true and a 64-character key string', async () => {
    const res = await request(app).get('/keys/moon');

    expect(res.statusCode).toBe(200);
    expect(res.body.result).toBe(true);
    expect(typeof res.body.key).toBe('string');
    expect(res.body.key).toHaveLength(64);
  });
});

