import express from 'express';
import pool from '../config/database';
import { authenticateToken } from '../middleware/auth';
import { ATTENDANCE_COLUMNS } from '../models/Attendance';

const router = express.Router();

// "Today" is CURRENT_DATE in the database's timezone, so every API instance
// behind the load balancer agrees on what day it is.

// Check in
router.post('/checkin', authenticateToken, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `INSERT INTO attendance (employee_id, date, check_in, status)
       VALUES ($1, CURRENT_DATE, NOW(), 'present')
       ON CONFLICT (employee_id, date) DO NOTHING
       RETURNING ${ATTENDANCE_COLUMNS}`,
      [req.user!.id]
    );
    if (rows.length === 0) {
      return res.status(400).json({ message: 'Already checked in today' });
    }
    res.status(201).json({ message: 'Checked in successfully', attendance: rows[0] });
  } catch (error) {
    console.error('Check-in failed:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Check out
router.post('/checkout', authenticateToken, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `UPDATE attendance SET
         check_out   = NOW(),
         total_hours = ROUND((EXTRACT(EPOCH FROM (NOW() - check_in)) / 3600)::numeric, 2)
       WHERE employee_id = $1 AND date = CURRENT_DATE AND check_out IS NULL
       RETURNING ${ATTENDANCE_COLUMNS}`,
      [req.user!.id]
    );
    if (rows.length > 0) {
      return res.json({ message: 'Checked out successfully', attendance: rows[0] });
    }

    // Nothing updated: work out why, to return the right message.
    const existing = await pool.query(
      'SELECT check_out FROM attendance WHERE employee_id = $1 AND date = CURRENT_DATE',
      [req.user!.id]
    );
    const message = existing.rows.length === 0
      ? 'No check-in record found for today'
      : 'Already checked out today';
    res.status(400).json({ message });
  } catch (error) {
    console.error('Check-out failed:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get today's attendance status
router.get('/status/today', authenticateToken, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${ATTENDANCE_COLUMNS} FROM attendance WHERE employee_id = $1 AND date = CURRENT_DATE`,
      [req.user!.id]
    );
    const attendance = rows[0] ?? null;
    res.json({
      hasCheckedIn: !!attendance,
      hasCheckedOut: !!attendance?.checkOut,
      attendance,
    });
  } catch (error) {
    console.error('Status lookup failed:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get attendance records for an employee (optional ?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD)
router.get('/:employeeId', authenticateToken, async (req, res) => {
  const employeeId = Number(req.params.employeeId);
  if (!Number.isInteger(employeeId) || employeeId <= 0) {
    return res.status(400).json({ message: 'Invalid employee id' });
  }
  try {
    const { startDate, endDate } = req.query;
    const params: unknown[] = [employeeId];
    let where = 'employee_id = $1';
    if (startDate && endDate) {
      params.push(startDate, endDate);
      where += ' AND date BETWEEN $2::date AND $3::date';
    }
    const { rows } = await pool.query(
      `SELECT ${ATTENDANCE_COLUMNS} FROM attendance WHERE ${where} ORDER BY date DESC`,
      params
    );
    res.json(rows);
  } catch (error: any) {
    if (error?.code === '22007' || error?.code === '22008') {
      return res.status(400).json({ message: 'Invalid date format, use YYYY-MM-DD' });
    }
    console.error('Attendance lookup failed:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
