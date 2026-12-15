import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, BookOpen, CheckCircle2, Map } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Navbar } from '../../components/Navbar';
import { Badge, Button, Card, CardHeader, CardSkeleton } from '../../components/ui';

export function CareerDetailPage() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [career, setCareer] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/careers/${id}`)
      .then((res) => setCareer(res.data))
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const body = loading ? (
    <CardSkeleton />
  ) : !career ? (
    <Card>Career record not found.</Card>
  ) : (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/careers"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#7027C8] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Career Explorer
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-heading text-2xl font-bold text-[#25213A]">{career.title}</h2>
            <Badge>{career.category}</Badge>
          </div>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#77738A]">
            {career.overview}
          </p>
        </div>

        <Link to={`/roadmaps?careerId=${career.id}`}>
          <Button>
            <Map className="h-4 w-4" /> Open Learning Roadmap
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Core Responsibilities" />
          <ul className="space-y-2.5 text-sm text-[#25213A]">
            {(career.responsibilities || []).map((r) => (
              <li key={r} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7027C8]" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Qualifications & Soft Skills" />
          <p className="text-sm leading-relaxed text-[#77738A]">
            <strong className="text-[#25213A]">Education: </strong>
            {career.required_qualifications}
          </p>
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#452078]">
              Key Soft Skills
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(career.soft_skills || []).map((s) => (
                <Badge key={s} variant="neutral">
                  {s}
                </Badge>
              ))}
            </div>
          </div>
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#452078]">
              Related Job Roles
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(career.related_roles || []).map((r) => (
                <Badge key={r} variant="purple">
                  {r}
                </Badge>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Required Technical Skills" />
          <div className="flex flex-wrap gap-2">
            {(career.technical_skills || []).map((sk) => (
              <div
                key={sk.id}
                className="rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] px-3 py-2 text-xs"
              >
                <span className="font-semibold text-[#25213A]">{sk.name}</span>
                <span className="ml-2 text-[#7027C8]">{sk.is_core ? 'Core' : 'Supporting'}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Recommended Certifications & Resources" />
          <div className="space-y-3 text-xs">
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-[#452078]">
                <Award className="h-4 w-4" /> Recommended Certifications
              </p>
              <ul className="list-disc pl-5 text-[#77738A]">
                {(career.recommended_certifications || []).map((cert) => (
                  <li key={cert}>{cert}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-[#452078]">
                <BookOpen className="h-4 w-4" /> Curated Learning Resources
              </p>
              <div className="space-y-1.5">
                {(career.learning_resources || []).map((res) => (
                  <a
                    key={res.title}
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-lg border border-[#E6D6FF] bg-[#F8F7FC] px-3 py-2 font-medium text-[#7027C8] hover:underline"
                  >
                    {res.title} ({res.type})
                  </a>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );

  if (isAuthenticated) {
    return (
      <DashboardLayout title="Career Profile" subtitle="Detailed role breakdown & learning path">
        {body}
      </DashboardLayout>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7FC]">
      <Navbar />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">{body}</div>
    </div>
  );
}
