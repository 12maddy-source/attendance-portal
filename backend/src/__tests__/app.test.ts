
import request from 'supertest';
import app from '../app';

describe('API basic tests', () => {
  test('GET / should return API welcome message', async () => {
    const response = await request(app).get('/');

    expect(response.status).toBe(200);
    expect(response.body.message).toBe(
      'Employee Attendance Management API'
    );
  });

  test('GET /health should return healthy status', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('healthy');
  });
});
