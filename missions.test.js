/**
 * @jest-environment node
 */

const request = require('supertest');

const app = require('./app');
const Missions = require('./data/missions.json');

// pour ne pas que le test passe par la connexion mongoose
jest.mock('./models/connection', () => jest.fn().mockResolvedValue());


describe('GET /missions', () => {
  it('returns result: true and the full list of missions', async () => {
    const res = await request(app).get('/missions');

    expect(res.statusCode).toBe(200);
    expect(res.body.result).toBe(true);
    // on s'attend à un résultat dans un tableau
    expect(Array.isArray(res.body.missions)).toBe(true);
    // il y a 10 éléments dans le tableau 
    expect(res.body.missions).toHaveLength(10);
    // la route renvoie exactement le contenu de data/missions.json
    expect(res.body.missions).toEqual(Missions);
  });

});
