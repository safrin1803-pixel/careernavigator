import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck, History, Info } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader, CardSkeleton } from '../../components/ui';

export function AssessmentPage() {
  const [assessment, setAssessment] = useState(null);
  const [history, setHistory] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentStep, setCurrentStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [viewMode, setViewMode] = useState('take'); // take | history | result
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    Promise.all([api.get('/assessments'), api.get('/assessments/history')])
      .then(async ([listRes, histRes]) => {
        setHistory(histRes.data || []);
        const first = listRes.data?.[0];
        if (first) {
          const detailRes = await api.get(`/assessments/${first.id}`);
          setAssessment(detailRes.data);
          const savedDraft = sessionStorage.getItem(`cn_assess_${first.id}`);
          if (savedDraft) {
            try {
              setAnswers(JSON.parse(savedDraft));
            } catch {
              // ignore invalid draft
            }
          }
        }
      })
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const updateAnswer = (qId, value) => {
    setAnswers((prev) => {
      const next = { ...prev, [qId]: value };
      if (assessment) {
        sessionStorage.setItem(`cn_assess_${assessment.id}`, JSON.stringify(next));
      }
      return next;
    });
  };

  const questions = assessment?.questions || [];
  const currentQ = questions[currentStep];

  const isQuestionAnswered = (q) => {
    if (!q) return false;
    const ans = answers[q.id];
    if (!ans) return false;
    if (q.question_type === 'rating') return Number(ans.rating_value) >= 1;
    return Array.isArray(ans.selected_option_ids) && ans.selected_option_ids.length > 0;
  };

  const handleNext = () => {
    if (currentQ?.is_required && !isQuestionAnswered(currentQ)) {
      toast.warning('Please answer this required question before continuing.');
      return;
    }
    setCurrentStep((s) => Math.min(s + 1, questions.length - 1));
  };

  const handleSubmit = async () => {
    for (const q of questions) {
      if (q.is_required && !isQuestionAnswered(q)) {
        toast.warning(`Please complete question ${q.order_index} (${q.category}).`);
        setCurrentStep(questions.indexOf(q));
        return;
      }
    }
    setSubmitting(true);
    try {
      const payload = {
        responses: questions.map((q) => ({
          question_id: q.id,
          selected_option_ids: answers[q.id]?.selected_option_ids || [],
          rating_value: answers[q.id]?.rating_value || null,
        })),
      };
      const res = await api.post(`/assessments/${assessment.id}/submit`, payload);
      setSubmissionResult(res.data);
      setViewMode('result');
      sessionStorage.removeItem(`cn_assess_${assessment.id}`);
      const histRes = await api.get('/assessments/history');
      setHistory(histRes.data || []);
      toast.success('Assessment scored and recommendations updated!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Smart Career Assessment">
        <CardSkeleton />
      </DashboardLayout>
    );
  }

  const answeredCount = questions.filter(isQuestionAnswered).length;
  const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  return (
    <DashboardLayout
      title="Smart Career Assessment Engine"
      subtitle="8-dimension guided evaluation across aptitude, reasoning, interests, and strengths"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button
            variant={viewMode === 'take' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setViewMode('take')}
          >
            <ClipboardCheck className="h-4 w-4" />
            Take Assessment
          </Button>
          <Button
            variant={viewMode === 'history' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setViewMode('history')}
          >
            <History className="h-4 w-4" />
            History ({history.length})
          </Button>
          {submissionResult && (
            <Button
              variant={viewMode === 'result' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setViewMode('result')}
            >
              Latest Results
            </Button>
          )}
        </div>
      </div>

      {/* Guidance Disclaimer */}
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#E6D6FF] bg-white p-4 text-xs text-[#77738A]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7027C8]" />
        <p>
          {assessment?.disclaimer ||
            'Recommendations provide structured guidance based on your submitted answers and skills. They do not scientifically determine or guarantee future career outcomes.'}
        </p>
      </div>

      {viewMode === 'take' && currentQ && (
        <Card className="mx-auto max-w-3xl" padding="p-7">
          <div className="mb-6">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold">
              <span className="text-[#452078]">
                Step {currentStep + 1} of {questions.length} &middot; {currentQ.category}
              </span>
              <span className="text-[#7027C8]">{progressPct}% Completed</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E6D6FF]">
              <div
                className="h-full rounded-full bg-[#7027C8] transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <Badge className="mb-3">{currentQ.category}</Badge>
          <h2 className="font-heading text-lg font-semibold text-[#25213A] sm:text-xl">
            {currentQ.question_text}
          </h2>
          <p className="mt-1 text-xs text-[#77738A]">
            {currentQ.question_type === 'multiple_selection'
              ? 'Select all options that apply.'
              : currentQ.question_type === 'rating'
                ? 'Choose a rating from 1 (Low) to 5 (High).'
                : 'Select the best option.'}
          </p>

          <div className="mt-6 space-y-3">
            {currentQ.question_type === 'rating' ? (
              <div className="grid grid-cols-5 gap-3">
                {[1, 2, 3, 4, 5].map((val) => {
                  const selected = answers[currentQ.id]?.rating_value === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateAnswer(currentQ.id, { rating_value: val })}
                      className={`rounded-xl border py-4 text-center font-heading text-lg font-bold transition-colors ${
                        selected
                          ? 'border-[#7027C8] bg-[#7027C8] text-white'
                          : 'border-[#E6D6FF] bg-[#F8F7FC] text-[#25213A] hover:border-[#7027C8]'
                      }`}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
            ) : (
              currentQ.options.map((opt) => {
                const selectedIds = answers[currentQ.id]?.selected_option_ids || [];
                const isSelected = selectedIds.includes(opt.id);
                const isMulti = currentQ.question_type === 'multiple_selection';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      if (isMulti) {
                        const nextIds = isSelected
                          ? selectedIds.filter((id) => id !== opt.id)
                          : [...selectedIds, opt.id];
                        updateAnswer(currentQ.id, { selected_option_ids: nextIds });
                      } else {
                        updateAnswer(currentQ.id, { selected_option_ids: [opt.id] });
                      }
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3.5 text-left text-sm transition-colors ${
                      isSelected
                        ? 'border-[#7027C8] bg-[#E6D6FF]/40 font-medium text-[#25213A]'
                        : 'border-[#E6D6FF] bg-white text-[#25213A] hover:bg-[#F8F7FC]'
                    }`}
                  >
                    <span>{opt.option_text}</span>
                    {isSelected && <CheckCircle2 className="h-5 w-5 shrink-0 text-[#7027C8]" />}
                  </button>
                );
              })
            )}
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-[#F8F7FC] pt-5">
            <Button
              variant="secondary"
              disabled={currentStep === 0}
              onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" /> Previous
            </Button>

            {currentStep < questions.length - 1 ? (
              <Button onClick={handleNext}>
                Next <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} loading={submitting}>
                Submit Assessment
              </Button>
            )}
          </div>
        </Card>
      )}

      {viewMode === 'result' && submissionResult && (
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Assessment Completed"
              subtitle={submissionResult.result.summary}
              action={
                <Badge variant="success">
                  Overall Engagement Score: {submissionResult.result.overall_score}%
                </Badge>
              }
            />
            <div className="grid gap-3 sm:grid-cols-4">
              {Object.entries(submissionResult.result.domain_scores || {}).map(([dom, val]) => (
                <div key={dom} className="rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] p-3">
                  <p className="text-xs text-[#77738A]">{dom}</p>
                  <p className="mt-1 font-heading text-lg font-bold text-[#7027C8]">{val} pts</p>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid gap-5 md:grid-cols-2">
            {(submissionResult.recommendations || []).slice(0, 6).map((rec) => (
              <Card key={rec.career_id} padding="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Badge className="mb-2">{rec.category}</Badge>
                    <h3 className="font-heading text-lg font-bold text-[#25213A]">
                      {rec.career_title}
                    </h3>
                  </div>
                  <div className="rounded-2xl bg-[#E6D6FF]/60 px-3.5 py-2 text-center">
                    <p className="font-heading text-xl font-bold text-[#7027C8]">
                      {rec.suitability_score}%
                    </p>
                    <p className="text-[10px] font-medium text-[#452078]">Match</p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-[#77738A]">
                  <strong className="text-[#25213A]">Education:</strong> {rec.required_education}
                </p>
                <div className="mt-3">
                  <p className="text-xs font-semibold text-[#16A34A]">Matching Strengths:</p>
                  <p className="mt-0.5 text-xs text-[#77738A]">
                    {rec.matching_strengths?.length ? rec.matching_strengths.join(', ') : 'Aligned interest profile'}
                  </p>
                </div>
                <div className="mt-2">
                  <p className="text-xs font-semibold text-[#F59E0B]">Skills to Develop:</p>
                  <p className="mt-0.5 text-xs text-[#77738A]">
                    {rec.missing_skills?.length ? rec.missing_skills.join(', ') : 'Core skills covered!'}
                  </p>
                </div>
                <div className="mt-4 flex gap-2 border-t border-[#F8F7FC] pt-3">
                  <Link to={`/careers/${rec.career_id}`} className="flex-1">
                    <Button variant="secondary" size="sm" className="w-full">
                      View Career
                    </Button>
                  </Link>
                  <Link to={rec.recommended_learning_path} className="flex-1">
                    <Button size="sm" className="w-full">
                      Learning Roadmap
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'history' && (
        <div className="space-y-4">
          {history.length === 0 ? (
            <Card>
              <p className="text-sm text-[#77738A]">
                No completed assessments yet. Take your first assessment to see historical scores.
              </p>
            </Card>
          ) : (
            history.map((item) => (
              <Card key={item.id} padding="p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-heading text-base font-semibold text-[#25213A]">
                      Submitted {new Date(item.created_at).toLocaleString()}
                    </p>
                    <p className="mt-1 text-xs text-[#77738A]">{item.summary}</p>
                  </div>
                  <Badge variant="purple">Score: {item.overall_score}%</Badge>
                </div>
              </Card>
            ))
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
