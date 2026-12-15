import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  Bot,
  Briefcase,
  Building2,
  ClipboardCheck,
  Compass,
  FileSearch,
  FileText,
  GitCompare,
  Globe,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Shield,
  Target,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const STUDENT_NAV = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Career Assessment', to: '/assessment', icon: ClipboardCheck },
  { label: 'Career Explorer', to: '/careers', icon: Compass },
  { label: 'What-If Simulator', to: '/simulator', icon: GitCompare },
  { label: 'Colleges & Fees', to: '/colleges', icon: Building2 },
  { label: 'Learning Roadmaps', to: '/roadmaps', icon: Map },
  { label: 'Resume Builder', to: '/resume-builder', icon: FileText },
  { label: 'ATS Analyzer', to: '/ats-analyzer', icon: FileSearch },
  { label: 'Job Matcher', to: '/job-matcher', icon: Target },
  { label: 'Portfolio Builder', to: '/portfolio', icon: Globe },
  { label: 'Jobs & Internships', to: '/jobs', icon: Briefcase },
  { label: 'Skill Practice', to: '/practice', icon: Award },
  { label: 'Readiness Score', to: '/readiness', icon: Activity },
  { label: 'AI Career Assistant', to: '/assistant', icon: Bot },
  { label: 'My Profile', to: '/profile', icon: UserCheck },
];

const ADMIN_NAV = [
  { label: 'Admin Overview', to: '/admin', icon: Shield },
  { label: 'Students', to: '/admin/students', icon: UserCheck },
  { label: 'Colleges & Fees', to: '/admin/colleges', icon: Building2 },
  { label: 'Careers & Skills', to: '/admin/careers', icon: Compass },
  { label: 'Assessments & Quizzes', to: '/admin/questions', icon: ClipboardCheck },
  { label: 'Jobs & Content', to: '/admin/jobs', icon: Briefcase },
];

export function DashboardLayout({ children, title, subtitle }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = isAdmin && location.pathname.startsWith('/admin') ? ADMIN_NAV : STUDENT_NAV;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-[#E6D6FF]/70 px-5">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#7027C8] text-white">
            <Compass className="h-4 w-4" />
          </div>
          <span className="font-heading text-base font-bold text-[#25213A]">
            Career<span className="text-[#7027C8]">Navigator</span>
          </span>
        </Link>
        <button
          type="button"
          className="rounded-lg p-1 text-[#77738A] lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#77738A]">
          {isAdmin && location.pathname.startsWith('/admin') ? 'Administration' : 'Student Workspace'}
        </p>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              location.pathname === item.to ||
              (item.to !== '/admin' && item.to !== '/dashboard' && location.pathname.startsWith(item.to));
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#E6D6FF]/70 text-[#452078]'
                    : 'text-[#77738A] hover:bg-[#F8F7FC] hover:text-[#25213A]'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#7027C8]' : ''}`} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#E6D6FF]/70 p-4">
        <div className="mb-3 rounded-xl bg-[#F8F7FC] px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-[#25213A]">{user?.full_name}</p>
          <p className="truncate text-[11px] text-[#77738A]">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/');
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E6D6FF] px-3 py-2 text-xs font-medium text-[#452078] transition-colors hover:bg-[#F8F7FC]"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F7FC]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#E6D6FF]/80 bg-white lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#25213A]/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 border-r border-[#E6D6FF] bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E6D6FF]/70 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-[#25213A] hover:bg-[#F8F7FC] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              {title && (
                <h1 className="font-heading text-base font-bold text-[#25213A] sm:text-lg">
                  {title}
                </h1>
              )}
              {subtitle && <p className="hidden text-xs text-[#77738A] sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isAdmin && !location.pathname.startsWith('/admin') && (
              <Link
                to="/admin"
                className="rounded-xl bg-[#E6D6FF]/60 px-3 py-1.5 text-xs font-semibold text-[#452078] hover:bg-[#E6D6FF]"
              >
                Admin Portal
              </Link>
            )}
            <Link
              to="/profile"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#7027C8] text-xs font-bold text-white"
              title={user?.full_name}
            >
              {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
