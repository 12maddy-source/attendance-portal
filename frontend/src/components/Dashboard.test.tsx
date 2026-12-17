
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import axios from 'axios';

import Dashboard from './Dashboard';
import { useAuth } from '../context/AuthContext';

jest.mock('axios');
jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;
const mockedUseAuth = useAuth as jest.Mock;

describe('Dashboard Component', () => {
  const mockLogout = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    mockedUseAuth.mockReturnValue({
      employee: {
        id: 1,
        name: 'John Smith',
      },
      logout: mockLogout,
    });

    mockedAxios.get.mockImplementation((url) => {
      if (url.includes('status/today')) {
        return Promise.resolve({
          data: {
            hasCheckedIn: false,
            hasCheckedOut: false,
          },
        });
      }

      return Promise.resolve({ data: [] });
    });
  });

  test('displays employee dashboard and name', async () => {
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(screen.getByText('Employee Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Welcome, John Smith')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Not Checked In')).toBeInTheDocument();
    });
  });

  test('displays Check In button when employee has not checked in', async () => {
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(await screen.findByRole('button', {
      name: 'Check In',
    })).toBeInTheDocument();
  });

  test('displays Check Out button when employee has checked in', async () => {
    mockedAxios.get.mockImplementation((url) => {
      if (url.includes('status/today')) {
        return Promise.resolve({
          data: {
            hasCheckedIn: true,
            hasCheckedOut: false,
          },
        });
      }

      return Promise.resolve({ data: [] });
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(await screen.findByRole('button', {
      name: 'Check Out',
    })).toBeInTheDocument();
  });

  test('displays Profile link and Attendance History', () => {
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', {
      name: 'My Profile',
    })).toHaveAttribute('href', '/profile');

    expect(screen.getByText('Attendance History')).toBeInTheDocument();
  });

  test('calls logout when Logout button is clicked', () => {
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', {
      name: 'Logout',
    }));

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
