/**
 * @jest-environment node
 */

const request = require('supertest');
const app = require('./app');
const Planets = require('./data/planets.json');

// pour ne pas que le test passe par la connexion mongoose
jest.mock('./models/connection', () => jest.fn().mockResolvedValue());

describe('GET /planets', () => {
  it('returns result: true and the 8 planets', async () => {
    const res = await request(app).get('/planets');

    expect(res.statusCode).toBe(200);
    expect(res.body.result).toBe(true);
      // on s'attend à un résultat dans un tableau
    expect(Array.isArray(res.body.planets)).toBe(true);
    // il y a 8 éléments dans le tableau 
    expect(res.body.planets).toHaveLength(8);
    // la route renvoie exactement le contenu de data/planets.json
    expect(res.body.planets).toEqual(Planets);
  });

});
