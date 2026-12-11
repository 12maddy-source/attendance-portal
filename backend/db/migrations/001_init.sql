-- Initial schema for the attendance portal.

CREATE TABLE IF NOT EXISTS employees (
  id            SERIAL PRIMARY KEY,
  employee_id   VARCHAR(50)  NOT NULL UNIQUE,
  name          VARCHAR(255) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  department    VARCHAR(255) NOT NULL,
  position      VARCHAR(255) NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attendance (
  id          SERIAL PRIMARY KEY,
  employee_id INTEGER      NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  date        DATE         NOT NULL,
  check_in    TIMESTAMPTZ  NOT NULL,
  check_out   TIMESTAMPTZ,
  status      VARCHAR(20)  NOT NULL DEFAULT 'present'
              CHECK (status IN ('present', 'absent', 'partial')),
  total_hours NUMERIC(6, 2) NOT NULL DEFAULT 0,
  UNIQUE (employee_id, date)
);
