import express from 'express';
import cors from 'cors';
import { appConfig } from './config/env';
import { connectDB } from './config/database';
import authRoutes from './routes/auth';
import employeeRoutes from './routes/employees';
import attendanceRoutes from './routes/attendance';

// Validate configuration first: exits immediately if JWT_SECRET is missing or weak.
const config = appConfig();

const app = express();

// Connect to PostgreSQL (exits if the database is unreachable)
connectDB();

// Middleware
app.use(cors({
  origin: config.corsOrigins,
  credentials: true
}));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/attendance', attendanceRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Employee Attendance Management API' });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.listen(config.port, () => {
  console.log(`Server running on port ${config.port}`);
});
