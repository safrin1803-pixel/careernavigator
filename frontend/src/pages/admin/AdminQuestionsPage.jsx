import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader, ConfirmDialog } from '../../components/ui';

export function AdminQuestionsPage() {
  const [questions, setQuestions] = useState([]);
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState({
    category: 'Python',
    difficulty: 'Beginner',
    question_text: '',
    opt0: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correct_option_index: 0,
    explanation: '',
    topic_tag: '',
  });
  const toast = useToast();

  const loadQuestions = async () => {
    try {
      const res = await api.get('/admin/quiz-questions');
      setQuestions(res.data.items || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  const createQuestion = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/quiz-questions', {
        category: form.category,
        difficulty: form.difficulty,
        question_text: form.question_text,
        options: [form.opt0, form.opt1, form.opt2, form.opt3].filter(Boolean),
        correct_option_index: Number(form.correct_option_index),
        explanation: form.explanation,
        topic_tag: form.topic_tag || form.category,
      });
      setForm({ ...form, question_text: '', opt0: '', opt1: '', opt2: '', opt3: '', explanation: '', topic_tag: '' });
      await loadQuestions();
      toast.success('Quiz question added to bank.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/admin/quiz-questions/${deleteId}`);
      setQuestions((prev) => prev.filter((q) => q.id !== deleteId));
      setDeleteId(null);
      toast.info('Question deleted.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="Skill Practice Question Bank" subtitle="Manage categorized multiple-choice questions and explanations">
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title="Add Practice Question" />
          <form onSubmit={createQuestion} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <select className="input-field" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}>
                {['Python', 'Java', 'C', 'SQL', 'Data Structures', 'Web Development', 'Database Management', 'Artificial Intelligence', 'Cybersecurity', 'Aptitude'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select className="input-field" value={form.difficulty} onChange={(e) => setForm((p) => ({ ...p, difficulty: e.target.value }))}>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
              </select>
            </div>
            <textarea rows={2} className="input-field" required placeholder="Question text" value={form.question_text} onChange={(e) => setForm((p) => ({ ...p, question_text: e.target.value }))} />
            <div className="grid grid-cols-2 gap-2">
              <input className="input-field" required placeholder="Option 0" value={form.opt0} onChange={(e) => setForm((p) => ({ ...p, opt0: e.target.value }))} />
              <input className="input-field" required placeholder="Option 1" value={form.opt1} onChange={(e) => setForm((p) => ({ ...p, opt1: e.target.value }))} />
              <input className="input-field" required placeholder="Option 2" value={form.opt2} onChange={(e) => setForm((p) => ({ ...p, opt2: e.target.value }))} />
              <input className="input-field" required placeholder="Option 3" value={form.opt3} onChange={(e) => setForm((p) => ({ ...p, opt3: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select className="input-field" value={form.correct_option_index} onChange={(e) => setForm((p) => ({ ...p, correct_option_index: e.target.value }))}>
                <option value={0}>Correct: Option 0</option>
                <option value={1}>Correct: Option 1</option>
                <option value={2}>Correct: Option 2</option>
                <option value={3}>Correct: Option 3</option>
              </select>
              <input className="input-field" placeholder="Topic tag" value={form.topic_tag} onChange={(e) => setForm((p) => ({ ...p, topic_tag: e.target.value }))} />
            </div>
            <input className="input-field" required placeholder="Explanation" value={form.explanation} onChange={(e) => setForm((p) => ({ ...p, explanation: e.target.value }))} />
            <Button type="submit" size="sm" className="w-full"><Plus className="h-4 w-4" /> Add Question</Button>
          </form>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader title={`Question Bank (${questions.length})`} />
          <div className="max-h-[65vh] space-y-2.5 overflow-y-auto text-xs">
            {questions.map((q) => (
              <div key={q.id} className="flex items-start justify-between gap-3 rounded-xl bg-[#F8F7FC] p-3">
                <div>
                  <div className="mb-1 flex gap-1.5">
                    <Badge>{q.category}</Badge>
                    <Badge variant="neutral">{q.difficulty}</Badge>
                  </div>
                  <p className="font-semibold text-[#25213A]">{q.question_text}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setDeleteId(q.id)}>
                  <Trash2 className="h-4 w-4 text-[#DC2626]" />
                </Button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        title="Delete Question"
        message="Remove this question from the skill practice bank?"
        confirmLabel="Delete"
      />
    </DashboardLayout>
  );
}
