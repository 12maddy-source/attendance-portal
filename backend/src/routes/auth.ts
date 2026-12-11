import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/database';
import { appConfig } from '../config/env';
import { EMPLOYEE_COLUMNS } from '../models/Employee';

const router = express.Router();

// Register employee
router.post('/register', async (req, res) => {
  try {
    const { employeeId, name, email, password, department, position } = req.body;

    if (!employeeId || !name || !email || !password || !department || !position) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const { rows } = await pool.query(
      `INSERT INTO employees (employee_id, name, email, password_hash, department, position)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${EMPLOYEE_COLUMNS}`,
      [employeeId, name, email, passwordHash, department, position]
    );

    res.status(201).json({
      message: 'Employee registered successfully',
      employee: rows[0],
    });
  } catch (error: any) {
    if (error?.code === '23505') {
      // unique_violation on email or employee_id
      return res.status(400).json({ message: 'Employee already exists' });
    }
    console.error('Register failed:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Login employee
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const { rows } = await pool.query(
      `SELECT ${EMPLOYEE_COLUMNS}, password_hash AS "passwordHash"
       FROM employees WHERE email = $1`,
      [email]
    );
    const found = rows[0];
    if (!found || !(await bcrypt.compare(password ?? '', found.passwordHash))) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const { passwordHash, ...employee } = found;
    const token = jwt.sign({ id: employee.id }, appConfig().jwtSecret, { expiresIn: '24h' });

    res.json({ token, employee });
  } catch (error) {
    console.error('Login failed:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
