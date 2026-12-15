import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Award,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Check,
  ClipboardCheck,
  Compass,
  FileText,
  Map,
  Target,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader, CardSkeleton, EmptyState } from '../../components/ui';

const CHART_COLORS = ['#7027C8', '#452078', '#B58AE8', '#16A34A', '#F59E0B'];

export function StudentDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const toast = useToast();

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/students/dashboard');
      setDashboard(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const markRead = async (id) => {
    try {
      await api.patch(`/students/notifications/${id}/read`);
      setDashboard((prev) => ({
        ...prev,
        widgets: {
          ...prev.widgets,
          notifications: prev.widgets.notifications.map((n) =>
            n.id === id ? { ...n, is_read: true } : n
          ),
        },
      }));
    } catch {
      toast.error('Could not update notification.');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Student Dashboard" subtitle="Loading your career workspace...">
        <div className="grid gap-5 md:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout title="Student Dashboard">
        <EmptyState
          icon={Activity}
          title="Unable to load dashboard"
          description={error}
          action={<Button onClick={loadDashboard}>Retry</Button>}
        />
      </DashboardLayout>
    );
  }

  const { welcome, overview_cards, charts, widgets } = dashboard;

  const overviewList = [
    {
      label: 'Assessment Status',
      value: overview_cards.assessment_status,
      sub: overview_cards.assessment_score ? `Score: ${overview_cards.assessment_score}%` : 'Take discovery quiz',
      icon: ClipboardCheck,
      to: '/assessment',
    },
    {
      label: 'Career Matches',
      value: overview_cards.career_recommendations_count,
      sub: 'Ranked career paths',
      icon: Compass,
      to: '/careers',
    },
    {
      label: 'Skills Completed',
      value: `${overview_cards.skills_completed} / ${overview_cards.total_skills_tracked}`,
      sub: 'Tracked in profile',
      icon: Award,
      to: '/profile',
    },
    {
      label: 'Resume Completion',
      value: `${overview_cards.resume_completion}%`,
      sub: widgets.resume_status?.count ? `${widgets.resume_status.count} saved` : 'Create resume',
      icon: FileText,
      to: '/resume-builder',
    },
    {
      label: 'Saved Colleges',
      value: overview_cards.saved_colleges,
      sub: 'Bookmarked institutions',
      icon: Building2,
      to: '/colleges',
    },
    {
      label: 'Job Matches',
      value: overview_cards.job_matches,
      sub: 'JD analyses saved',
      icon: Target,
      to: '/job-matcher',
    },
  ];

  return (
    <DashboardLayout
      title="Student Dashboard"
      subtitle="Real-time overview of your career readiness, skills, and progress"
    >
      {/* Welcome Banner */}
      <Card className="mb-6 bg-white" padding="p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge>Student Workspace</Badge>
              {welcome.target_career && (
                <Badge variant="success">Target: {welcome.target_career}</Badge>
              )}
            </div>
            <h2 className="mt-2 font-heading text-2xl font-bold text-[#25213A]">
              Welcome back, {welcome.full_name}
            </h2>
            <p className="mt-1 text-sm text-[#77738A]">
              {welcome.headline ||
                'Keep building your skills, complete your roadmap milestones, and refine your resume.'}
            </p>
          </div>

          <div className="min-w-[240px] rounded-2xl border border-[#E6D6FF] bg-[#F8F7FC] p-4">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#452078]">Profile Completion</span>
              <span className="text-[#7027C8]">{welcome.profile_completion}%</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#E6D6FF]">
              <div
                className="h-full rounded-full bg-[#7027C8] transition-all"
                style={{ width: `${welcome.profile_completion}%` }}
              />
            </div>
            <div className="mt-2.5 flex justify-between text-[11px]">
              <span className="text-[#77738A]">Shared across all tools</span>
              <Link to="/profile" className="font-semibold text-[#7027C8] hover:underline">
                Update Profile
              </Link>
            </div>
          </div>
        </div>
      </Card>

      {/* 6 Overview Cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {overviewList.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.label} to={item.to}>
              <Card padding="p-4" className="h-full transition-colors hover:border-[#7027C8]/60">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#77738A]">{item.label}</span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E6D6FF]/60 text-[#7027C8]">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-2 font-heading text-xl font-bold text-[#25213A]">{item.value}</p>
                <p className="mt-0.5 text-[11px] text-[#77738A]">{item.sub}</p>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Recharts Visualizations */}
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Skill Proficiency Progress"
            subtitle="Proficiency ratings from your centralized student profile"
            action={
              <Link to="/profile" className="text-xs font-semibold text-[#7027C8] hover:underline">
                Manage Skills
              </Link>
            }
          />
          {charts.skill_progress.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.skill_progress} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6D6FF" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#77738A' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#77738A' }} />
                  <Tooltip />
                  <Bar dataKey="proficiency" fill="#7027C8" radius={[6, 6, 0, 0]} name="Proficiency %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={Award}
              title="No skills added yet"
              description="Add your current technical and soft skills to visualize proficiency."
              action={
                <Link to="/profile">
                  <Button size="sm">Add Skills</Button>
                </Link>
              }
            />
          )}
        </Card>

        <Card>
          <CardHeader
            title="Career Interest Distribution"
            subtitle="Domain alignment from assessment and career scoring"
            action={
              <Link to="/assessment" className="text-xs font-semibold text-[#7027C8] hover:underline">
                Retake Assessment
              </Link>
            }
          />
          {charts.career_interest_distribution.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.career_interest_distribution}
                    dataKey="score"
                    nameKey="domain"
                    cx="50%"
                    cy="50%"
                    outerRadius={84}
                    label={({ domain }) => domain.split(' ')[0]}
                  >
                    {charts.career_interest_distribution.map((entry, idx) => (
                      <Cell key={entry.domain} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={Compass}
              title="No interest data yet"
              description="Complete the Smart Career Assessment to chart your domain interests."
              action={
                <Link to="/assessment">
                  <Button size="sm">Start Assessment</Button>
                </Link>
              }
            />
          )}
        </Card>

        <Card>
          <CardHeader
            title="Assessment Dimension Scores"
            subtitle="Category performance from your latest Smart Career Assessment"
          />
          {charts.assessment_performance.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={charts.assessment_performance}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 28, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6D6FF" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#77738A' }} />
                  <YAxis type="category" dataKey="category" width={110} tick={{ fontSize: 10, fill: '#25213A' }} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#B58AE8" radius={[0, 6, 6, 0]} name="Score %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={ClipboardCheck}
              title="Assessment not completed"
              description="Submit the 8-part career assessment to see your category breakdown."
              action={
                <Link to="/assessment">
                  <Button size="sm">Take Assessment</Button>
                </Link>
              }
            />
          )}
        </Card>

        <Card>
          <CardHeader
            title="Learning Roadmap Progress"
            subtitle="Completion percentage across Beginner, Intermediate, Advanced, and Job Ready"
            action={
              <Link to="/roadmaps" className="text-xs font-semibold text-[#7027C8] hover:underline">
                Open Roadmap
              </Link>
            }
          />
          {charts.learning_progress.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.learning_progress} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6D6FF" />
                  <XAxis dataKey="level" tick={{ fontSize: 11, fill: '#77738A' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#77738A' }} />
                  <Tooltip />
                  <Bar dataKey="pct" fill="#16A34A" radius={[6, 6, 0, 0]} name="Completed %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={Map}
              title="Select a roadmap"
              description="Open the Learning Roadmaps module to track milestones."
              action={
                <Link to="/roadmaps">
                  <Button size="sm">Explore Roadmaps</Button>
                </Link>
              }
            />
          )}
        </Card>
      </div>

      {/* Dashboard Widgets */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recommended Careers */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recommended Careers"
            subtitle="Guidance based on your assessment, skills, and interests (not guaranteed predictions)"
            action={
              <Link to="/careers">
                <Button variant="secondary" size="sm">
                  Explore All
                </Button>
              </Link>
            }
          />
          <div className="space-y-3">
            {widgets.recommended_careers.map((rec) => (
              <div
                key={rec.career_id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E6D6FF]/70 bg-[#F8F7FC] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/careers/${rec.career_id}`}
                      className="font-heading text-sm font-bold text-[#25213A] hover:text-[#7027C8]"
                    >
                      {rec.title}
                    </Link>
                    <Badge>{rec.category}</Badge>
                  </div>
                  {rec.missing_skills?.length > 0 && (
                    <p className="mt-1 text-xs text-[#77738A]">
                      Focus skills: {rec.missing_skills.slice(0, 3).join(', ')}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="font-heading text-lg font-bold text-[#7027C8]">
                      {rec.suitability_score}%
                    </p>
                    <p className="text-[10px] text-[#77738A]">Suitability</p>
                  </div>
                  <Link to={`/roadmaps?careerId=${rec.career_id}`}>
                    <Button size="sm" variant="secondary">
                      Roadmap
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Career Readiness & Resume & Portfolio Status */}
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Career Readiness Score"
              subtitle="Weighted preparation summary"
              action={
                <Link to="/readiness" className="text-xs font-semibold text-[#7027C8] hover:underline">
                  Details
                </Link>
              }
            />
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#7027C8] font-heading text-xl font-bold text-white">
                {widgets.readiness.overall_readiness_score}%
              </div>
              <p className="text-xs leading-relaxed text-[#77738A]">
                {widgets.readiness.disclaimer}
              </p>
            </div>
          </Card>

          <Card>
            <CardHeader title="Resume & Portfolio Status" />
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-[#F8F7FC] p-3">
                <span className="font-medium text-[#25213A]">
                  Resumes ({widgets.resume_status.count})
                </span>
                <Link to="/resume-builder" className="font-semibold text-[#7027C8] hover:underline">
                  {widgets.resume_status.completion_score}% Complete
                </Link>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#F8F7FC] p-3">
                <span className="font-medium text-[#25213A]">Personal Portfolio</span>
                <Link to="/portfolio" className="font-semibold text-[#7027C8] hover:underline">
                  {widgets.portfolio_status.is_published ? 'Published' : 'Draft / Setup'}
                </Link>
              </div>
            </div>
          </Card>
        </div>

        {/* Saved Opportunities & Colleges */}
        <Card>
          <CardHeader title="Saved Opportunities & Colleges" />
          <div className="space-y-2.5 text-xs">
            {widgets.saved_opportunities.map((job) => (
              <Link
                key={job.id}
                to="/jobs"
                className="flex items-center justify-between rounded-xl bg-[#F8F7FC] p-3 hover:bg-[#E6D6FF]/35"
              >
                <div>
                  <p className="font-semibold text-[#25213A]">{job.title}</p>
                  <p className="text-[#77738A]">{job.organization}</p>
                </div>
                <Badge>{job.type}</Badge>
              </Link>
            ))}
            {widgets.saved_colleges_list.map((col) => (
              <Link
                key={col.id}
                to="/colleges"
                className="flex items-center justify-between rounded-xl bg-[#F8F7FC] p-3 hover:bg-[#E6D6FF]/35"
              >
                <div>
                  <p className="font-semibold text-[#25213A]">{col.name}</p>
                  <p className="text-[#77738A]">
                    {col.city}, {col.state}
                  </p>
                </div>
                <Badge variant="neutral">College</Badge>
              </Link>
            ))}
            {widgets.saved_opportunities.length === 0 &&
              widgets.saved_colleges_list.length === 0 && (
                <p className="text-xs text-[#77738A]">
                  Bookmark colleges or job opportunities to track them here.
                </p>
              )}
          </div>
        </Card>

        {/* Recent Activities */}
        <Card>
          <CardHeader title="Recent Activities" />
          <div className="space-y-2.5">
            {widgets.recent_activities.slice(0, 5).map((act) => (
              <div key={act.id} className="flex items-start gap-2.5 text-xs">
                <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7027C8]" />
                <div>
                  <p className="font-medium text-[#25213A]">{act.details || act.action}</p>
                  <p className="text-[11px] text-[#77738A]">
                    {new Date(act.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader title="Notifications" />
          <div className="space-y-2.5">
            {widgets.notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-3 text-xs ${
                  n.is_read ? 'border-[#F8F7FC] bg-[#F8F7FC]/60' : 'border-[#E6D6FF] bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold text-[#25213A]">
                    <Bell className="h-3.5 w-3.5 text-[#7027C8]" />
                    {n.title}
                  </div>
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => markRead(n.id)}
                      className="rounded p-1 text-[#7027C8] hover:bg-[#E6D6FF]/50"
                      title="Mark as read"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p className="mt-1 text-[#77738A]">{n.message}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
