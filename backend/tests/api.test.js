// E1 – Testy integracyjne REST API SalaGo (Jest + Supertest)
// Adres API pochodzi ze zmiennej LIVE_APP_URL, więc te same testy
// działają lokalnie i na adresie produkcyjnym w chmurze.
const request = require('supertest');

const API = process.env.LIVE_APP_URL || 'http://localhost:3000';

const nowaSala = {
  nazwa: `TEST-${Date.now()}`,
  budynek: 'T',
  pietro: 1,
  pojemnosc: 25,
  wyposazenie: ['rzutnik', 'tablica'],
  dostepna: true
};

let idNowejSali;

describe('SalaGo REST API', () => {
  test('GET /health zwraca 200 i status UP', async () => {
    const res = await request(API).get('/health');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ status: 'UP' });
  });

  test('GET /api/sale zwraca 200 i listę sal o poprawnej strukturze', async () => {
    const res = await request(API).get('/api/sale');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);

    for (const sala of res.body) {
      expect(typeof sala.id).toBe('number');
      expect(typeof sala.nazwa).toBe('string');
      expect(typeof sala.budynek).toBe('string');
      expect(Number.isInteger(sala.pietro)).toBe(true);
      expect(Number.isInteger(sala.pojemnosc)).toBe(true);
      expect(Array.isArray(sala.wyposazenie)).toBe(true);
      expect(typeof sala.dostepna).toBe('boolean');
    }
  });

  test('POST /api/sale tworzy salę i zwraca 201 Created', async () => {
    const res = await request(API).post('/api/sale').send(nowaSala);

    expect(res.status).toBe(201);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toMatchObject(nowaSala);
    expect(typeof res.body.id).toBe('number');

    idNowejSali = res.body.id;
  });

  test('GET /api/sale/:id zwraca utworzoną salę', async () => {
    const res = await request(API).get(`/api/sale/${idNowejSali}`);

    expect(res.status).toBe(200);
    expect(res.body.nazwa).toBe(nowaSala.nazwa);
  });

  test('POST /api/sale z błędnymi danymi zwraca 400 i komunikat', async () => {
    const res = await request(API)
      .post('/api/sale')
      .send({ ...nowaSala, pojemnosc: -5 });

    expect(res.status).toBe(400);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(typeof res.body.error).toBe('string');
  });

  test('DELETE /api/sale/:id usuwa salę testową (204)', async () => {
    const res = await request(API).delete(`/api/sale/${idNowejSali}`);
    expect(res.status).toBe(204);

    const sprawdz = await request(API).get(`/api/sale/${idNowejSali}`);
    expect(sprawdz.status).toBe(404);
  });
});
