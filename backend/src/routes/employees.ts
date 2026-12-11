import express from 'express';
import pool from '../config/database';
import { authenticateToken } from '../middleware/auth';
import { EMPLOYEE_COLUMNS } from '../models/Employee';

const router = express.Router();

const parseId = (value: string): number | null => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// Get all employees
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { rows } = await pool.query(`SELECT ${EMPLOYEE_COLUMNS} FROM employees ORDER BY id`);
    res.json(rows);
  } catch (error) {
    console.error('List employees failed:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get employee by ID
router.get('/:id', authenticateToken, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: 'Employee not found' });
  try {
    const { rows } = await pool.query(`SELECT ${EMPLOYEE_COLUMNS} FROM employees WHERE id = $1`, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error('Get employee failed:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update employee (only the fields that are sent are changed)
router.put('/:id', authenticateToken, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: 'Employee not found' });
  try {
    const { name, email, department, position } = req.body;
    const { rows } = await pool.query(
      `UPDATE employees SET
         name       = COALESCE($2, name),
         email      = COALESCE($3, email),
         department = COALESCE($4, department),
         position   = COALESCE($5, position)
       WHERE id = $1
       RETURNING ${EMPLOYEE_COLUMNS}`,
      [id, name ?? null, email ?? null, department ?? null, position ?? null]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    res.json(rows[0]);
  } catch (error: any) {
    if (error?.code === '23505') {
      return res.status(400).json({ message: 'Email already in use' });
    }
    console.error('Update employee failed:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete employee (their attendance records are removed with them)
router.delete('/:id', authenticateToken, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: 'Employee not found' });
  try {
    const { rowCount } = await pool.query('DELETE FROM employees WHERE id = $1', [id]);
    if (!rowCount) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    res.json({ message: 'Employee deleted successfully' });
  } catch (error) {
    console.error('Delete employee failed:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
