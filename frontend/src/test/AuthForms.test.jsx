import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn().mockRejectedValue(new Error('No token')),
    post: vi.fn(),
  },
  getApiErrorMessage: (err) => err?.message || 'Error',
}));

describe('Authentication Forms', () => {
  it('validates empty login submission', async () => {
    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/enter a valid email address/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });
  });

  it('validates mismatched passwords on registration', async () => {
    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <RegisterPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    fireEvent.change(screen.getByPlaceholderText('Priya Nair'), {
      target: { value: 'Test User' },
    });
    fireEvent.change(screen.getByPlaceholderText('priya@university.edu'), {
      target: { value: 'test@university.edu' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Min 8 chars/i), {
      target: { value: 'Password123' },
    });
    fireEvent.change(screen.getByPlaceholderText('Re-enter password'), {
      target: { value: 'Mismatch123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
  });
});
