
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';

import Register from './Register';
import { useAuth } from '../context/AuthContext';

jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

const mockedUseAuth = useAuth as jest.Mock;

const LocationDisplay = () => {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
};

describe('Register Component', () => {
  const mockRegister = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    mockedUseAuth.mockReturnValue({
      register: mockRegister,
    });
  });

  const renderRegister = () =>
    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
        <LocationDisplay />
      </MemoryRouter>
    );

  test('displays registration form and all six fields', () => {
    renderRegister();

    expect(screen.getByText('Employee Registration')).toBeInTheDocument();

    expect(screen.getByLabelText('Employee ID:')).toBeInTheDocument();
    expect(screen.getByLabelText('Name:')).toBeInTheDocument();
    expect(screen.getByLabelText('Email:')).toBeInTheDocument();
    expect(screen.getByLabelText('Password:')).toBeInTheDocument();
    expect(screen.getByLabelText('Department:')).toBeInTheDocument();
    expect(screen.getByLabelText('Position:')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Register' })).toBeInTheDocument();
  });

  test('allows user to enter registration information', () => {
    renderRegister();

    const fields = {
      'Employee ID:': 'EMP001',
      'Name:': 'John Smith',
      'Email:': 'john@example.com',
      'Password:': 'password123',
      'Department:': 'IT',
      'Position:': 'Developer',
    };

    Object.entries(fields).forEach(([label, value]) => {
      fireEvent.change(screen.getByLabelText(label), {
        target: { value },
      });
    });

    Object.entries(fields).forEach(([label, value]) => {
      expect(screen.getByLabelText(label)).toHaveValue(value);
    });
  });

  test('submits all registration information successfully', async () => {
    mockRegister.mockResolvedValueOnce(undefined);

    renderRegister();

    const fields = {
      'Employee ID:': 'EMP001',
      'Name:': 'John Smith',
      'Email:': 'john@example.com',
      'Password:': 'password123',
      'Department:': 'IT',
      'Position:': 'Developer',
    };

    Object.entries(fields).forEach(([label, value]) => {
      fireEvent.change(screen.getByLabelText(label), {
        target: { value },
      });
    });

    fireEvent.click(screen.getByRole('button', { name: 'Register' }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        employeeId: 'EMP001',
        name: 'John Smith',
        email: 'john@example.com',
        password: 'password123',
        department: 'IT',
        position: 'Developer',
      });
    });
  });

  test('redirects to login after successful registration', async () => {
    mockRegister.mockResolvedValueOnce(undefined);

    renderRegister();

    const fields = {
      'Employee ID:': 'EMP001',
      'Name:': 'John Smith',
      'Email:': 'john@example.com',
      'Password:': 'password123',
      'Department:': 'IT',
      'Position:': 'Developer',
    };

    Object.entries(fields).forEach(([label, value]) => {
      fireEvent.change(screen.getByLabelText(label), {
        target: { value },
      });
    });

    fireEvent.click(screen.getByRole('button', { name: 'Register' }));

    expect(await screen.findByText('Login Page')).toBeInTheDocument();
  });

  test('displays error when registration fails', async () => {
    mockRegister.mockRejectedValueOnce(
      new Error('Email already exists')
    );

    renderRegister();

    const fields = {
      'Employee ID:': 'EMP001',
      'Name:': 'John Smith',
      'Email:': 'john@example.com',
      'Password:': 'password123',
      'Department:': 'IT',
      'Position:': 'Developer',
    };

    Object.entries(fields).forEach(([label, value]) => {
      fireEvent.change(screen.getByLabelText(label), {
        target: { value },
      });
    });

    fireEvent.click(screen.getByRole('button', { name: 'Register' }));

    expect(
      await screen.findByText('Email already exists')
    ).toBeInTheDocument();
  });

  test('disables register button while registration is processing', async () => {
    let resolveRegister: () => void = () => {};

    mockRegister.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        resolveRegister = resolve;
      })
    );

    renderRegister();

    const fields = {
      'Employee ID:': 'EMP001',
      'Name:': 'John Smith',
      'Email:': 'john@example.com',
      'Password:': 'password123',
      'Department:': 'IT',
      'Position:': 'Developer',
    };

    Object.entries(fields).forEach(([label, value]) => {
      fireEvent.change(screen.getByLabelText(label), {
        target: { value },
      });
    });

    fireEvent.click(screen.getByRole('button', { name: 'Register' }));

    expect(
      screen.getByRole('button', { name: 'Registering...' })
    ).toBeDisabled();

    resolveRegister();

    expect(await screen.findByText('Login Page')).toBeInTheDocument();
  });
});
