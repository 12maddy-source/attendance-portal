
import request from 'supertest';
import app from '../app';
import pool from '../config/database';
import bcrypt from 'bcryptjs';

jest.mock('../config/database', () => ({
  __esModule: true,
  default: {
    query: jest.fn()
  }
}));

jest.mock('bcryptjs', () => ({
  __esModule: true,
  default: {
    hash: jest.fn(),
    compare: jest.fn()
  }
}));

const mockQuery = pool.query as jest.Mock;

describe('Authentication API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Registration fails when required fields are missing', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'John' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('All fields are required');
    expect(mockQuery).not.toHaveBeenCalled();
  });

  test('Registration succeeds with valid information', async () => {
    const employee = {
      id: 1,
      employeeId: 'EMP001',
      name: 'John Smith',
      email: 'john@example.com',
      department: 'IT',
      position: 'Developer',
      createdAt: '2026-12-17'
    };

    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');
    mockQuery.mockResolvedValue({ rows: [employee] });

    const response = await request(app)
      .post('/api/auth/register')
      .send({
        employeeId: 'EMP001',
        name: 'John Smith',
        email: 'john@example.com',
        password: 'password123',
        department: 'IT',
        position: 'Developer'
      });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe('Employee registered successfully');
    expect(response.body.employee).toEqual(employee);
    expect(bcrypt.hash).toHaveBeenCalledWith('password123', 10);
  });

  test('Registration rejects an employee who already exists', async () => {
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');
    mockQuery.mockRejectedValue({ code: '23505' });

    const response = await request(app)
      .post('/api/auth/register')
      .send({
        employeeId: 'EMP001',
        name: 'John Smith',
        email: 'john@example.com',
        password: 'password123',
        department: 'IT',
        position: 'Developer'
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Employee already exists');
  });

  test('Login succeeds with correct credentials', async () => {
    const employee = {
      id: 1,
      employeeId: 'EMP001',
      name: 'John Smith',
      email: 'john@example.com',
      department: 'IT',
      position: 'Developer',
      createdAt: '2026-12-17',
      passwordHash: 'hashed-password'
    };

    mockQuery.mockResolvedValue({ rows: [employee] });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'john@example.com',
        password: 'password123'
      });

    expect(response.status).toBe(200);
    expect(response.body.token).toBeDefined();
    expect(response.body.employee.email).toBe('john@example.com');
    expect(response.body.employee.passwordHash).toBeUndefined();
  });

  test('Login fails with incorrect credentials', async () => {
    mockQuery.mockResolvedValue({
      rows: [{
        id: 1,
        passwordHash: 'hashed-password'
      }]
    });

    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'john@example.com',
        password: 'wrong-password'
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Invalid credentials');
  });
});
