import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { ResumeBuilderPage } from '../pages/resume/ResumeBuilderPage';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
  getApiErrorMessage: (err) => err?.message || 'Error',
}));

describe('ResumeBuilderPage', () => {
  it('loads saved resume and renders live template preview', async () => {
    localStorage.setItem('cn_access_token', 'fake-token');
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { id: 'u1', full_name: 'Aarav Sharma', email: 'a@edu.in', role: 'student' },
        });
      }
      if (url === '/resumes') {
        return Promise.resolve({
          data: {
            items: [
              {
                id: 'r1',
                title: 'Full Stack Resume',
                target_role: 'Full Stack Developer',
                template_name: 'Modern Professional',
                summary_text: 'Final year CS student.',
                completion_score: 70,
                content: {
                  personal: { full_name: 'Aarav Sharma', email: 'a@edu.in' },
                  education: [{ degree: 'B.Tech', institution: 'NIT Demo' }],
                  skills: { programming_languages: ['Python', 'JavaScript'] },
                  projects: [],
                  experience: [],
                  certifications: [],
                  additional: {},
                },
                sections: [
                  { section_key: 'summary', section_title: 'Professional Summary', order_index: 1, is_visible: true },
                ],
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <ResumeBuilderPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Live Preview \(Modern Professional\)/i)).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Aarav Sharma' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Download PDF/i })).toBeInTheDocument();
    });

    localStorage.clear();
  });
});
