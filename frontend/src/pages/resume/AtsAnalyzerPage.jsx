import { useEffect, useState } from 'react';
import { FileSearch, Trash2, Upload } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader, ConfirmDialog } from '../../components/ui';

export function AtsAnalyzerPage() {
  const [resumes, setResumes] = useState([]);
  const [history, setHistory] = useState([]);
  const [file, setFile] = useState(null);
  const [resumeId, setResumeId] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const toast = useToast();

  useEffect(() => {
    Promise.all([api.get('/resumes'), api.get('/ats/history')])
      .then(([rRes, hRes]) => {
        setResumes(rRes.data.items || []);
        setHistory(hRes.data.items || []);
      })
      .catch(() => {});
  }, []);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!file && !resumeId) {
      toast.warning('Upload a PDF/DOCX file or select a saved resume.');
      return;
    }
    setAnalyzing(true);
    try {
      const formData = new FormData();
      if (file) formData.append('file', file);
      if (resumeId && !file) formData.append('resume_id', resumeId);
      formData.append('target_role', targetRole);
      formData.append('job_description', jobDescription);

      const res = await api.post('/ats/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(res.data);
      setHistory((prev) => [res.data, ...prev]);
      toast.success('ATS check completed!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/ats/${deleteId}`);
      setHistory((prev) => prev.filter((x) => x.id !== deleteId));
      if (result?.id === deleteId) setResult(null);
      setDeleteId(null);
      toast.info('Analysis and uploaded file removed.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="ATS Resume Analyzer"
      subtitle="Transparent compatibility scoring, keyword detection, section completeness & readability check"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title="Upload or Select Resume" subtitle="PDF or DOCX up to 5 MB" />
          <form onSubmit={handleAnalyze} className="space-y-4">
            <div className="rounded-xl border border-dashed border-[#B58AE8] bg-[#F8F7FC] p-4 text-center">
              <Upload className="mx-auto mb-2 h-6 w-6 text-[#7027C8]" />
              <input
                type="file"
                accept=".pdf,.docx"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  if (e.target.files?.[0]) setResumeId('');
                }}
                className="w-full text-xs text-[#77738A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Or Analyze Builder Resume</label>
              <select
                className="input-field"
                value={resumeId}
                onChange={(e) => {
                  setResumeId(e.target.value);
                  if (e.target.value) setFile(null);
                }}
              >
                <option value="">Select saved resume...</option>
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Target Job Role</label>
              <input
                className="input-field"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Full Stack Developer"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Job Description (Optional)</label>
              <textarea
                rows={4}
                className="input-field"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste job requirements to check keyword alignment..."
              />
            </div>

            <Button type="submit" loading={analyzing} className="w-full">
              <FileSearch className="h-4 w-4" /> Analyze Resume
            </Button>
          </form>
        </Card>

        <div className="space-y-6 lg:col-span-7">
          {result && (
            <Card>
              <CardHeader
                title={`ATS Check: ${result.file_name}`}
                subtitle={result.scoring_criteria?.notice}
                action={<Badge variant="purple">{result.compatibility_score}% Compatibility</Badge>}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-[#F8F7FC] p-3.5 text-xs">
                  <p className="text-[#77738A]">Compatibility Score</p>
                  <p className="font-heading text-2xl font-bold text-[#7027C8]">
                    {result.compatibility_score}%
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8F7FC] p-3.5 text-xs">
                  <p className="text-[#77738A]">Skills / Keyword Match</p>
                  <p className="font-heading text-2xl font-bold text-[#452078]">
                    {result.skills_match_pct}%
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-3 text-xs">
                <div>
                  <p className="font-semibold text-[#16A34A]">Relevant Matched Keywords</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {(result.matched_keywords || []).map((k) => (
                      <Badge key={k} variant="success">
                        {k}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="font-semibold text-[#F59E0B]">Missing Keywords</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {(result.missing_keywords || []).map((k) => (
                      <Badge key={k} variant="warning">
                        {k}
                      </Badge>
                    ))}
                  </div>
                </div>
                {result.missing_sections?.length > 0 && (
                  <p className="text-[#DC2626]">
                    <strong>Missing Sections:</strong> {result.missing_sections.join(', ')}
                  </p>
                )}
                {result.formatting_concerns?.length > 0 && (
                  <div>
                    <p className="font-semibold text-[#DC2626]">Formatting & Readability Notes</p>
                    <ul className="mt-1 list-disc pl-4 text-[#77738A]">
                      {result.formatting_concerns.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div>
                  <p className="font-semibold text-[#452078]">Recommendations</p>
                  <ul className="mt-1 list-disc pl-4 text-[#25213A]">
                    {(result.recommendations || []).map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="Saved ATS History" />
            <div className="space-y-2.5 text-xs">
              {history.length === 0 ? (
                <p className="text-[#77738A]">No ATS checks saved yet.</p>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] p-3"
                  >
                    <button
                      type="button"
                      onClick={() => setResult(item)}
                      className="text-left hover:underline"
                    >
                      <p className="font-semibold text-[#25213A]">{item.file_name}</p>
                      <p className="text-[#77738A]">
                        {item.target_role || 'General'} &middot; {item.compatibility_score}% score
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(item.id)}
                      className="rounded p-1.5 text-[#DC2626] hover:bg-red-50"
                      aria-label="Delete analysis"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete ATS Analysis"
        message="This will remove the analysis record and any uploaded file from storage."
        confirmLabel="Delete"
      />
    </DashboardLayout>
  );
}
