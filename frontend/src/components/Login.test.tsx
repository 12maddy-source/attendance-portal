
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';

import Login from './Login';
import { useAuth } from '../context/AuthContext';

jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

const mockedUseAuth = useAuth as jest.Mock;

const LocationDisplay = () => {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
};

describe('Login Component', () => {
  const mockLogin = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    mockedUseAuth.mockReturnValue({
      login: mockLogin,
    });
  });

  const renderLogin = () =>
    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<div>Dashboard Page</div>} />
          <Route path="/register" element={<div>Register Page</div>} />
        </Routes>
        <LocationDisplay />
      </MemoryRouter>
    );

  test('displays login form and its fields', () => {
    renderLogin();

    expect(screen.getByText('Employee Login')).toBeInTheDocument();
    expect(screen.getByLabelText('Email:')).toBeInTheDocument();
    expect(screen.getByLabelText('Password:')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument();
  });

  test('allows user to enter email and password', () => {
    renderLogin();

    fireEvent.change(screen.getByLabelText('Email:'), {
      target: { value: 'john@example.com' },
    });

    fireEvent.change(screen.getByLabelText('Password:'), {
      target: { value: 'password123' },
    });

    expect(screen.getByLabelText('Email:')).toHaveValue('john@example.com');
    expect(screen.getByLabelText('Password:')).toHaveValue('password123');
  });

  test('redirects to dashboard after successful login', async () => {
    mockLogin.mockResolvedValueOnce(undefined);

    renderLogin();

    fireEvent.change(screen.getByLabelText('Email:'), {
      target: { value: 'john@example.com' },
    });

    fireEvent.change(screen.getByLabelText('Password:'), {
      target: { value: 'password123' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(await screen.findByText('Dashboard Page')).toBeInTheDocument();

    expect(mockLogin).toHaveBeenCalledWith(
      'john@example.com',
      'password123'
    );
  });

  test('displays error when login fails', async () => {
    mockLogin.mockRejectedValueOnce(new Error('Invalid credentials'));

    renderLogin();

    fireEvent.change(screen.getByLabelText('Email:'), {
      target: { value: 'john@example.com' },
    });

    fireEvent.change(screen.getByLabelText('Password:'), {
      target: { value: 'wrongpassword' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(
      await screen.findByText('Invalid credentials')
    ).toBeInTheDocument();
  });

  test('disables login button while login is processing', async () => {
    let resolveLogin: () => void = () => {};

    mockLogin.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        resolveLogin = resolve;
      })
    );

    renderLogin();

    fireEvent.change(screen.getByLabelText('Email:'), {
      target: { value: 'john@example.com' },
    });

    fireEvent.change(screen.getByLabelText('Password:'), {
      target: { value: 'password123' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(
      screen.getByRole('button', { name: 'Logging in...' })
    ).toBeDisabled();

     resolveLogin();

    await waitFor(() => {
      expect(screen.getByText('Dashboard Page')).toBeInTheDocument();
    });
  });

  test('register link points to the registration page', () => {
    renderLogin();

    expect(
      screen.getByRole('link', { name: 'Register here' })
    ).toHaveAttribute('href', '/register');
  });
});