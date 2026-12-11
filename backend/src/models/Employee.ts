// Public shape of an employee (never includes the password hash).
export interface Employee {
  id: number;
  employeeId: string;
  name: string;
  email: string;
  department: string;
  position: string;
  createdAt: string;
}

// SELECT list that maps the employees table to the Employee shape.
export const EMPLOYEE_COLUMNS = `
  id,
  employee_id AS "employeeId",
  name,
  email,
  department,
  position,
  created_at  AS "createdAt"
`;
