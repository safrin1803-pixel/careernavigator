import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { LandingPage } from '../pages/public/LandingPage';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
  getApiErrorMessage: (err) => err?.message || 'Error',
}));

describe('LandingPage', () => {
  it('renders hero heading and real database stats', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        statistics: {
          career_paths: 10,
          listed_colleges: 4,
          skills_and_assessments: 65,
          student_profiles: 2,
        },
        featured_careers: [
          {
            id: 'c1',
            title: 'Full Stack Developer',
            category: 'Software Development',
            overview: 'Builds full-stack apps.',
            required_qualifications: 'B.Tech CS',
            skills: ['React', 'Python'],
          },
        ],
        faqs: [{ question: 'How does it work?', answer: 'Transparently.' }],
      },
    });

    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <LandingPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    expect(
      screen.getByText('Your Future Starts With the Right Career.')
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('10')).toBeInTheDocument();
      expect(screen.getByText('Full Stack Developer')).toBeInTheDocument();
    });
  });
});
