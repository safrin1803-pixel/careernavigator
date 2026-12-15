import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { StudentDashboardPage } from '../pages/student/StudentDashboardPage';
import api from '../services/api';

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }) => <div data-testid="chart">{children}</div>,
  BarChart: ({ children }) => <div>{children}</div>,
  Bar: () => <div />,
  XAxis: () => <div />,
  YAxis: () => <div />,
  CartesianGrid: () => <div />,
  Tooltip: () => <div />,
  PieChart: ({ children }) => <div>{children}</div>,
  Pie: ({ children }) => <div>{children}</div>,
  Cell: () => <div />,
}));

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
  getApiErrorMessage: (err) => err?.message || 'Error',
}));

describe('StudentDashboardPage', () => {
  it('renders dashboard overview cards and widgets from API', async () => {
    localStorage.setItem('cn_access_token', 'fake-token');
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { id: 'u1', full_name: 'Aarav Sharma', email: 'a@edu.in', role: 'student' },
        });
      }
      if (url === '/students/dashboard') {
        return Promise.resolve({
          data: {
            welcome: {
              full_name: 'Aarav Sharma',
              headline: 'CS Student',
              profile_completion: 75,
              target_career: 'Full Stack Developer',
            },
            overview_cards: {
              assessment_status: 'Completed',
              assessment_score: 90,
              career_recommendations_count: 5,
              skills_completed: 4,
              total_skills_tracked: 5,
              resume_completion: 86,
              saved_colleges: 2,
              job_matches: 1,
            },
            charts: {
              skill_progress: [{ name: 'Python', proficiency: 80 }],
              assessment_performance: [],
              career_interest_distribution: [{ domain: 'Software', score: 85 }],
              learning_progress: [],
            },
            widgets: {
              recommended_careers: [
                {
                  career_id: 'c1',
                  title: 'Full Stack Developer',
                  category: 'Software Development',
                  suitability_score: 88,
                  missing_skills: ['Docker'],
                },
              ],
              readiness: {
                overall_readiness_score: 74,
                disclaimer: 'Guidance summary only.',
              },
              recent_activities: [],
              saved_opportunities: [],
              saved_colleges_list: [],
              resume_status: { count: 1, completion_score: 86 },
              portfolio_status: { exists: false, is_published: false },
              notifications: [],
            },
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <StudentDashboardPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Welcome back, Aarav Sharma/i)).toBeInTheDocument();
      expect(screen.getByText('74%')).toBeInTheDocument();
      expect(screen.getByText('Full Stack Developer')).toBeInTheDocument();
    });

    localStorage.clear();
  });
});
