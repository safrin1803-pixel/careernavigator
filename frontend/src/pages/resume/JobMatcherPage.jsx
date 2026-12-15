import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Target } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader } from '../../components/ui';

export function JobMatcherPage() {
  const [resumes, setResumes] = useState([]);
  const [history, setHistory] = useState([]);
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [resumeId, setResumeId] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [tailoring, setTailoring] = useState(false);
  const [result, setResult] = useState(null);
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api.get('/resumes'), api.get('/job-matches/history')])
      .then(([rRes, hRes]) => {
        setResumes(rRes.data.items || []);
        setHistory(hRes.data.items || []);
      })
      .catch(() => {});
  }, []);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/job-matches/analyze', {
        title,
        company: company || null,
        job_description: jobDescription,
        resume_id: resumeId || null,
      });
      setResult(res.data);
      setHistory((prev) => [res.data, ...prev]);
      toast.success('Job description matched against your profile!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleTailorResume = async () => {
    if (!result?.id) return;
    setTailoring(true);
    try {
      const res = await api.post(`/job-matches/${result.id}/tailor-resume`);
      toast.success(`Created tailored resume: ${res.data.title}`);
      navigate('/resume-builder');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setTailoring(false);
    }
  };

  return (
    <DashboardLayout
      title="Job Description Matching Engine"
      subtitle="Extract role requirements, compare against your profile & resume, and generate tailored improvements"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title="Paste Job Description" />
          <form onSubmit={handleAnalyze} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">Role Title *</label>
              <input
                className="input-field"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Junior Full Stack Developer"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Company (Optional)</label>
              <input
                className="input-field"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company name"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Compare With Resume</label>
              <select
                className="input-field"
                value={resumeId}
                onChange={(e) => setResumeId(e.target.value)}
              >
                <option value="">Profile Skills Only</option>
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Job Description *</label>
              <textarea
                rows={6}
                required
                minLength={30}
                className="input-field"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the full job description (skills, degree, responsibilities)..."
              />
            </div>
            <Button type="submit" loading={loading} className="w-full">
              <Target className="h-4 w-4" /> Calculate Match Score
            </Button>
          </form>
        </Card>

        <div className="space-y-6 lg:col-span-7">
          {result && (
            <Card>
              <CardHeader
                title={`${result.job_title}${result.company ? ` — ${result.company}` : ''}`}
                action={<Badge variant="purple">{result.overall_match_score}% Overall Match</Badge>}
              />
              <div className="space-y-3 text-xs">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-[#F8F7FC] p-3">
                    <p className="font-semibold text-[#452078]">Education Compatibility</p>
                    <p className="mt-1 text-[#77738A]">{result.education_compatibility}</p>
                  </div>
                  <div className="rounded-xl bg-[#F8F7FC] p-3">
                    <p className="font-semibold text-[#452078]">Experience Compatibility</p>
                    <p className="mt-1 text-[#77738A]">{result.experience_compatibility}</p>
                  </div>
                </div>

                <div>
                  <p className="font-semibold text-[#16A34A]">Matched Skills</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {(result.matched_skills || []).map((s) => (
                      <Badge key={s} variant="success">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="font-semibold text-[#F59E0B]">Partially Matched Skills</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {(result.partial_skills || []).map((s) => (
                      <Badge key={s} variant="warning">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="font-semibold text-[#DC2626]">Missing Skills</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {(result.missing_skills || []).map((s) => (
                      <Badge key={s} variant="error">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="font-semibold text-[#452078]">Suggested Improvements</p>
                  <ul className="mt-1 list-disc pl-4 text-[#25213A]">
                    {(result.suggested_improvements || []).map((imp) => (
                      <li key={imp}>{imp}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2">
                  <Button size="sm" onClick={handleTailorResume} loading={tailoring}>
                    <Sparkles className="h-4 w-4" /> Generate Tailored Resume Version
                  </Button>
                </div>
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="Saved Job Analyses" />
            <div className="space-y-2.5 text-xs">
              {history.length === 0 ? (
                <p className="text-[#77738A]">No job analyses saved yet.</p>
              ) : (
                history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setResult(item)}
                    className="flex w-full items-center justify-between rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] p-3 text-left hover:bg-[#E6D6FF]/35"
                  >
                    <div>
                      <p className="font-semibold text-[#25213A]">{item.job_title}</p>
                      <p className="text-[#77738A]">{item.company || 'Unspecified company'}</p>
                    </div>
                    <Badge variant="purple">{item.overall_match_score}%</Badge>
                  </button>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
