import { useEffect, useState } from 'react';
import { Activity, AlertCircle, CheckCircle2, Info } from 'lucide-react';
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
import { Badge, Card, CardHeader, CardSkeleton } from '../../components/ui';

export function ReadinessPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api
      .get('/students/readiness')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <DashboardLayout title="Career Readiness Analyzer">
        <CardSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Career Readiness Analyzer"
      subtitle="Transparent weighted readiness breakdown across 6 preparation pillars"
    >
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#E6D6FF] bg-white p-4 text-xs text-[#77738A]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7027C8]" />
        <p>{data.disclaimer}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader title="Overall Readiness Index" subtitle={data.target_career || 'General Profile'} />
          <div className="my-4 flex flex-col items-center">
            <div className="flex h-32 w-32 items-center justify-center rounded-full border-8 border-[#E6D6FF] bg-[#F8F7FC]">
              <span className="font-heading text-3xl font-bold text-[#7027C8]">
                {data.overall_readiness_score}%
              </span>
            </div>
            <p className="mt-3 text-center text-xs text-[#77738A]">
              Calculated from weighted assessment, skills, roadmap, resume, job match, and quiz metrics.
            </p>
          </div>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader title="Component-Wise Scores" />
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.components} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6D6FF" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#77738A' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#77738A' }} />
                <Tooltip />
                <Bar dataKey="score" fill="#7027C8" radius={[6, 6, 0, 0]} name="Component %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader title="Skill Strengths" />
          <div className="flex flex-wrap gap-2">
            {data.strengths.length > 0 ? (
              data.strengths.map((s) => (
                <Badge key={s} variant="success">
                  <CheckCircle2 className="h-3 w-3" /> {s}
                </Badge>
              ))
            ) : (
              <p className="text-xs text-[#77738A]">Add skills to your profile to highlight strengths.</p>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader title="Areas for Improvement" />
          <ul className="space-y-2 text-xs text-[#77738A]">
            {data.areas_for_improvement.length > 0 ? (
              data.areas_for_improvement.map((a) => (
                <li key={a} className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                  <span>{a}</span>
                </li>
              ))
            ) : (
              <li>Core target skills are currently covered.</li>
            )}
          </ul>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader title="Suggested Next Actions" />
          <ul className="space-y-2 text-xs text-[#25213A]">
            {data.suggested_next_actions.length > 0 ? (
              data.suggested_next_actions.map((act) => (
                <li key={act} className="flex items-start gap-2">
                  <Activity className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7027C8]" />
                  <span>{act}</span>
                </li>
              ))
            ) : (
              <li>Great momentum! Keep practicing quizzes and applying to matched roles.</li>
            )}
          </ul>
        </Card>
      </div>
    </DashboardLayout>
  );
}
