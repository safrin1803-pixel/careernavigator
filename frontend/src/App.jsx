import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './routes/ProtectedRoute';

import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { AdminLoginPage } from './pages/auth/AdminLoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';

import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { ProfilePage } from './pages/student/ProfilePage';
import { AssessmentPage } from './pages/student/AssessmentPage';
import { RoadmapPage } from './pages/student/RoadmapPage';
import { JobsExplorerPage } from './pages/student/JobsExplorerPage';
import { AiAssistantPage } from './pages/student/AiAssistantPage';
import { SkillPracticePage } from './pages/student/SkillPracticePage';
import { ReadinessPage } from './pages/student/ReadinessPage';

import { CareerExplorerPage } from './pages/career/CareerExplorerPage';
import { CareerDetailPage } from './pages/career/CareerDetailPage';
import { WhatIfSimulatorPage } from './pages/career/WhatIfSimulatorPage';
import { CollegeExplorerPage } from './pages/colleges/CollegeExplorerPage';

import { ResumeBuilderPage } from './pages/resume/ResumeBuilderPage';
import { AtsAnalyzerPage } from './pages/resume/AtsAnalyzerPage';
import { JobMatcherPage } from './pages/resume/JobMatcherPage';

import { PortfolioBuilderPage } from './pages/portfolio/PortfolioBuilderPage';
import { PublicPortfolioPage } from './pages/portfolio/PublicPortfolioPage';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminStudentsPage } from './pages/admin/AdminStudentsPage';
import { AdminCollegesPage } from './pages/admin/AdminCollegesPage';
import { AdminCareersPage } from './pages/admin/AdminCareersPage';
import { AdminQuestionsPage } from './pages/admin/AdminQuestionsPage';
import { AdminJobsContentPage } from './pages/admin/AdminJobsContentPage';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/careers" element={<CareerExplorerPage />} />
            <Route path="/careers/:id" element={<CareerDetailPage />} />
            <Route path="/colleges" element={<CollegeExplorerPage />} />
            <Route path="/p/:slug" element={<PublicPortfolioPage />} />

            {/* Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Protected Student Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <StudentDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/assessment"
              element={
                <ProtectedRoute>
                  <AssessmentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/simulator"
              element={
                <ProtectedRoute>
                  <WhatIfSimulatorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/roadmaps"
              element={
                <ProtectedRoute>
                  <RoadmapPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/resume-builder"
              element={
                <ProtectedRoute>
                  <ResumeBuilderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/ats-analyzer"
              element={
                <ProtectedRoute>
                  <AtsAnalyzerPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/job-matcher"
              element={
                <ProtectedRoute>
                  <JobMatcherPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/portfolio"
              element={
                <ProtectedRoute>
                  <PortfolioBuilderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/jobs"
              element={
                <ProtectedRoute>
                  <JobsExplorerPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/practice"
              element={
                <ProtectedRoute>
                  <SkillPracticePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/readiness"
              element={
                <ProtectedRoute>
                  <ReadinessPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/assistant"
              element={
                <ProtectedRoute>
                  <AiAssistantPage />
                </ProtectedRoute>
              }
            />

            {/* Protected Admin Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/students"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminStudentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/colleges"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminCollegesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/careers"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminCareersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/questions"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminQuestionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/jobs"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminJobsContentPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
