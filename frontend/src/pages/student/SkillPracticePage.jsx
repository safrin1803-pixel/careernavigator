import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, XCircle } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader } from '../../components/ui';

export function SkillPracticePage() {
  const [categories, setCategories] = useState([]);
  const [selectedCat, setSelectedCat] = useState('Python');
  const [difficulty, setDifficulty] = useState('all');
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [seconds, setSeconds] = useState(0);
  const [quizActive, setQuizActive] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const toast = useToast();

  useEffect(() => {
    Promise.all([api.get('/practice/categories'), api.get('/practice/history')])
      .then(([catRes, histRes]) => {
        setCategories(catRes.data.categories || []);
        setHistory(histRes.data.items || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!quizActive) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [quizActive]);

  const startQuiz = async () => {
    setResult(null);
    setAnswers({});
    setSeconds(0);
    try {
      const res = await api.get('/practice/questions', {
        params: { category: selectedCat, difficulty },
      });
      const qs = res.data.items || [];
      if (qs.length === 0) {
        toast.info('No questions matched that category/difficulty filter.');
        return;
      }
      setQuestions(qs);
      setQuizActive(true);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const submitQuiz = async () => {
    const payloadAnswers = questions
      .filter((q) => answers[q.id] !== undefined)
      .map((q) => ({ question_id: q.id, selected_option_index: answers[q.id] }));

    if (payloadAnswers.length === 0) {
      toast.warning('Select at least one answer before submitting.');
      return;
    }

    try {
      const res = await api.post('/practice/submit', {
        category: selectedCat,
        difficulty,
        duration_seconds: seconds,
        answers: payloadAnswers,
      });
      setQuizActive(false);
      setResult(res.data);
      setHistory((prev) => [res.data, ...prev]);
      toast.success(`Quiz graded: ${res.data.score_percentage}%`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Skill Assessment & Practice"
      subtitle="Timed topic quizzes across 10 core subjects with explanations and weak-topic tracking"
    >
      <Card className="mb-6" padding="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              className="input-field max-w-xs"
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({c.question_count} Qs)
                </option>
              ))}
            </select>
            <select
              className="input-field max-w-[160px]"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="all">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
            </select>
            <Button onClick={startQuiz}>Start Timed Quiz</Button>
          </div>
          {quizActive && (
            <Badge variant="purple">
              <Clock className="h-3.5 w-3.5" /> {seconds}s elapsed
            </Badge>
          )}
        </div>
      </Card>

      {quizActive && (
        <div className="mb-6 space-y-4">
          {questions.map((q, idx) => (
            <Card key={q.id} padding="p-5">
              <div className="mb-2 flex items-center justify-between text-xs">
                <Badge>{q.difficulty}</Badge>
                <span className="text-[#77738A]">{q.topic_tag}</span>
              </div>
              <h3 className="font-heading text-base font-semibold text-[#25213A]">
                {idx + 1}. {q.question_text}
              </h3>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {q.options.map((opt, oIdx) => {
                  const chosen = answers[q.id] === oIdx;
                  return (
                    <button
                      key={oIdx}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, [q.id]: oIdx }))}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                        chosen
                          ? 'border-[#7027C8] bg-[#E6D6FF]/50 font-semibold text-[#452078]'
                          : 'border-[#E6D6FF] bg-white hover:bg-[#F8F7FC]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </Card>
          ))}
          <Button onClick={submitQuiz} size="lg">
            Submit Practice Quiz
          </Button>
        </div>
      )}

      {result && (
        <Card className="mb-6">
          <CardHeader
            title={`${result.category} Quiz Result`}
            subtitle={`Completed in ${result.duration_seconds}s`}
            action={
              <Badge variant={result.score_percentage >= 60 ? 'success' : 'warning'}>
                {result.correct_answers}/{result.total_questions} ({result.score_percentage}%)
              </Badge>
            }
          />
          {result.weak_topics?.length > 0 && (
            <p className="mb-4 text-xs text-[#F59E0B]">
              <strong>Weak topics identified:</strong> {result.weak_topics.join(', ')}
            </p>
          )}
          <div className="space-y-3">
            {result.answer_details.map((d) => (
              <div key={d.question_id} className="rounded-xl bg-[#F8F7FC] p-3.5 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#25213A]">
                  {d.is_correct ? (
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                  ) : (
                    <XCircle className="h-4 w-4 text-[#DC2626]" />
                  )}
                  <span>{d.question_text}</span>
                </div>
                <p className="mt-1 text-[#77738A]">{d.explanation}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title="Previous Practice Attempts" />
        <div className="space-y-2 text-xs">
          {history.length === 0 ? (
            <p className="text-[#77738A]">No quiz attempts recorded yet.</p>
          ) : (
            history.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] p-3"
              >
                <div>
                  <p className="font-semibold text-[#25213A]">
                    {h.category} ({h.correct_answers}/{h.total_questions})
                  </p>
                  <p className="text-[#77738A]">
                    {h.weak_topics?.length
                      ? `Weak topics: ${h.weak_topics.join(', ')}`
                      : 'Strong accuracy across tested topics'}
                  </p>
                </div>
                <Badge variant="purple">{h.score_percentage}%</Badge>
              </div>
            ))
          )}
        </div>
      </Card>
    </DashboardLayout>
  );
}
