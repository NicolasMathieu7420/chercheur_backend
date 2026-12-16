/**
 * @jest-environment node
 */

const request = require('supertest');
const app = require('./app');
const Phases = require('./data/phases.json');

// pour ne pas que le test passe par la connexion mongoose
jest.mock('./models/connection', () => jest.fn().mockResolvedValue());


describe('GET /phases', () => {
  it('returns result: true and the 8 moon phases', async () => {
    const res = await request(app).get('/phases');

    expect(res.statusCode).toBe(200);
    expect(res.body.result).toBe(true);
     // on s'attend à un résultat dans un tableau
    expect(Array.isArray(res.body.phases)).toBe(true);
    // il y a 8 éléments dans le tableau 
    expect(res.body.phases).toHaveLength(8);
    // la route renvoie exactement le contenu de data/phases.json
    expect(res.body.phases).toEqual(Phases);
  });
});

describe('GET /phases/:idPhase', () => {
  it('returns the requested phase', async () => {
    const res = await request(app).get('/phases/pleine_lune');

    expect(res.statusCode).toBe(200);
    expect(res.body.result).toBe(true);
    expect(res.body.phase.idPhase).toBe('pleine_lune');
    expect(res.body.phase.name).toBe('Pleine lune');
  });

});
