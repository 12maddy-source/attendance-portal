export type AttendanceStatus = 'present' | 'absent' | 'partial';

export interface Attendance {
  id: number;
  employeeId: number;
  date: string; // YYYY-MM-DD
  checkIn: string;
  checkOut: string | null;
  status: AttendanceStatus;
  totalHours: number;
}

// SELECT list that maps the attendance table to the Attendance shape.
export const ATTENDANCE_COLUMNS = `
  id,
  employee_id         AS "employeeId",
  date,
  check_in            AS "checkIn",
  check_out           AS "checkOut",
  status,
  total_hours::float8 AS "totalHours"
`;
