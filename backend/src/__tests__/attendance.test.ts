
import request from 'supertest';
import app from '../app';
import pool from '../config/database';
import jwt from 'jsonwebtoken';
import { appConfig } from '../config/env';

jest.mock('../config/database', () => ({
  __esModule: true,
  default: {
    query: jest.fn()
  }
}));

const mockQuery = pool.query as jest.Mock;

const token = jwt.sign(
  { id: 1 },
  appConfig().jwtSecret
);

const employee = {
  id: 1,
  employeeId: 'EMP001',
  name: 'John Smith',
  email: 'john@example.com',
  department: 'IT',
  position: 'Developer',
  createdAt: '2026-12-17'
};

describe('Attendance API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Employee can check in and check out', async () => {
    // Check in: authentication lookup, then attendance insert.
    mockQuery
      .mockResolvedValueOnce({ rows: [employee] })
      .mockResolvedValueOnce({
        rows: [{ id: 1, checkIn: '09:00', checkOut: null }]
      });

    const checkIn = await request(app)
      .post('/api/attendance/checkin')
      .set('Authorization', `Bearer ${token}`);

    expect(checkIn.status).toBe(201);
    expect(checkIn.body.message).toBe('Checked in successfully');

    // Check out: authentication lookup, then attendance update.
    mockQuery
      .mockResolvedValueOnce({ rows: [employee] })
      .mockResolvedValueOnce({
        rows: [{ id: 1, checkIn: '09:00', checkOut: '17:00' }]
      });

    const checkOut = await request(app)
      .post('/api/attendance/checkout')
      .set('Authorization', `Bearer ${token}`);

    expect(checkOut.status).toBe(200);
    expect(checkOut.body.message).toBe('Checked out successfully');
  });

  test('Unauthenticated user cannot access attendance', async () => {
    const response = await request(app)
      .get('/api/attendance/status/today');

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Access token required');
    expect(mockQuery).not.toHaveBeenCalled();
  });
});
