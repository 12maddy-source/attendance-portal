
import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import Profile from './Profile';
import { useAuth } from '../context/AuthContext';

jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

const mockedUseAuth = useAuth as jest.Mock;

describe('Profile Component', () => {
  test('shows a message when no employee is logged in', () => {
    mockedUseAuth.mockReturnValue({
      employee: null,
    });

    render(<Profile />);

    expect(
      screen.getByText('Employee information not available.')
    ).toBeInTheDocument();
  });

  test('displays employee information when employee is logged in', () => {
    mockedUseAuth.mockReturnValue({
      employee: {
        employeeId: 'EMP001',
        name: 'John Smith',
        email: 'john@example.com',
        department: 'Engineering',
        position: 'Software Developer',
      },
    });

    render(<Profile />);

    expect(screen.getByText('Employee Profile')).toBeInTheDocument();
    expect(screen.getByText('EMP001')).toBeInTheDocument();
    expect(screen.getByText('John Smith')).toBeInTheDocument();
    expect(screen.getByText('john@example.com')).toBeInTheDocument();
    expect(screen.getByText('Engineering')).toBeInTheDocument();
    expect(screen.getByText('Software Developer')).toBeInTheDocument();
  });
});
