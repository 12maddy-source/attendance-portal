import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import pool from '../config/database';
import { appConfig } from '../config/env';
import { EMPLOYEE_COLUMNS } from '../models/Employee';

export const authenticateToken = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  let decoded: { id: number };
  try {
    decoded = jwt.verify(token, appConfig().jwtSecret) as { id: number };
  } catch {
    return res.status(403).json({ message: 'Invalid token' });
  }

  try {
    const { rows } = await pool.query(
      `SELECT ${EMPLOYEE_COLUMNS} FROM employees WHERE id = $1`,
      [decoded.id]
    );
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid token' });
    }
    req.user = rows[0];
    next();
  } catch (error) {
    console.error('Auth lookup failed:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};
