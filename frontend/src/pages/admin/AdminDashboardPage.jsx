import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Building2, ClipboardCheck, Compass, FileText, Globe, Shield, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Button, Card, CardHeader, CardSkeleton } from '../../components/ui';

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <DashboardLayout title="Admin Portal">
        <CardSkeleton />
      </DashboardLayout>
    );
  }

  const m = data.metrics;
  const cards = [
    { label: 'Registered Students', value: m.total_registered_students, icon: Users },
    { label: 'Active Students', value: m.active_students, icon: Shield },
    { label: 'Completed Assessments', value: m.completed_assessments, icon: ClipboardCheck },
    { label: 'AI Resume Generations', value: m.resume_generations, icon: FileText },
    { label: 'Published Portfolios', value: m.published_portfolios, icon: Globe },
    { label: 'Career Recommendations', value: m.career_recommendations, icon: Compass },
  ];

  return (
    <DashboardLayout
      title="Administrator Analytics Dashboard"
      subtitle="Live database metrics and platform management controls"
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.label} padding="p-5" className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-[#77738A]">{c.label}</p>
                <p className="mt-1 font-heading text-2xl font-bold text-[#25213A]">{c.value}</p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6D6FF]/70 text-[#7027C8]">
                <Icon className="h-5 w-5" />
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader title="Platform Activity Overview" subtitle="Live counts queried from PostgreSQL" />
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.chart_summary} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6D6FF" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#77738A' }} />
                <YAxis tick={{ fontSize: 11, fill: '#77738A' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#7027C8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader title="Catalog & Management Modules" />
          <div className="space-y-2.5 text-xs">
            {[
              { label: `Manage Students (${m.total_registered_students})`, to: '/admin/students', icon: Users },
              { label: `Manage Colleges, Depts & Fees (${m.colleges_count})`, to: '/admin/colleges', icon: Building2 },
              { label: `Manage Careers & Skills (${m.careers_count})`, to: '/admin/careers', icon: Compass },
              { label: `Manage Assessment & Quiz Bank (${m.quiz_questions_count})`, to: '/admin/questions', icon: BarChart3 },
              { label: `Manage Jobs & Platform Content (${m.jobs_count})`, to: '/admin/jobs', icon: FileText },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center justify-between rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] px-4 py-3 font-semibold text-[#452078] hover:bg-[#E6D6FF]/50"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-[#7027C8]" />
                    {item.label}
                  </span>
                  <Button size="sm" variant="ghost">
                    Open
                  </Button>
                </Link>
              );
            })}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
