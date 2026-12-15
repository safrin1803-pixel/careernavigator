import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader, ConfirmDialog } from '../../components/ui';

export function AdminCareersPage() {
  const [careers, setCareers] = useState([]);
  const [skills, setSkills] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [careerForm, setCareerForm] = useState({
    title: '',
    category: 'Software Development',
    overview: '',
    required_qualifications: "Bachelor's degree in related field",
    is_featured: false,
  });
  const [skillForm, setSkillForm] = useState({
    name: '',
    category: 'Programming Languages',
    skill_type: 'technical',
  });
  const toast = useToast();

  const loadAll = async () => {
    try {
      const [cRes, sRes] = await Promise.all([api.get('/careers'), api.get('/admin/skills')]);
      setCareers(cRes.data.items || []);
      setSkills(sRes.data.items || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const createCareer = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/careers', careerForm);
      setCareerForm({ ...careerForm, title: '', overview: '' });
      await loadAll();
      toast.success('Career created.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const createSkill = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/skills', skillForm);
      setSkillForm({ ...skillForm, name: '' });
      await loadAll();
      toast.success('Skill added.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/${deleteTarget.type}/${deleteTarget.id}`);
      await loadAll();
      setDeleteTarget(null);
      toast.info('Deleted.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="Careers & Skills Management" subtitle="Maintain career catalog and standardized skill taxonomy">
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Add Career Path" />
          <form onSubmit={createCareer} className="space-y-3 text-xs">
            <input className="input-field" required placeholder="Career Title" value={careerForm.title} onChange={(e) => setCareerForm((p) => ({ ...p, title: e.target.value }))} />
            <input className="input-field" required placeholder="Category" value={careerForm.category} onChange={(e) => setCareerForm((p) => ({ ...p, category: e.target.value }))} />
            <textarea rows={2} className="input-field" required placeholder="Overview (min 10 chars)" value={careerForm.overview} onChange={(e) => setCareerForm((p) => ({ ...p, overview: e.target.value }))} />
            <input className="input-field" required placeholder="Required Qualifications" value={careerForm.required_qualifications} onChange={(e) => setCareerForm((p) => ({ ...p, required_qualifications: e.target.value }))} />
            <label className="flex items-center gap-2 font-medium">
              <input type="checkbox" checked={careerForm.is_featured} onChange={(e) => setCareerForm((p) => ({ ...p, is_featured: e.target.checked }))} />
              Feature on Public Landing Page
            </label>
            <Button type="submit" size="sm"><Plus className="h-4 w-4" /> Create Career</Button>
          </form>
        </Card>

        <Card>
          <CardHeader title="Add Skill" />
          <form onSubmit={createSkill} className="space-y-3 text-xs">
            <input className="input-field" required placeholder="Skill Name" value={skillForm.name} onChange={(e) => setSkillForm((p) => ({ ...p, name: e.target.value }))} />
            <input className="input-field" required placeholder="Category" value={skillForm.category} onChange={(e) => setSkillForm((p) => ({ ...p, category: e.target.value }))} />
            <select className="input-field" value={skillForm.skill_type} onChange={(e) => setSkillForm((p) => ({ ...p, skill_type: e.target.value }))}>
              <option value="technical">Technical</option>
              <option value="soft">Soft Skill</option>
            </select>
            <Button type="submit" size="sm"><Plus className="h-4 w-4" /> Add Skill</Button>
          </form>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title={`Careers (${careers.length})`} />
          <div className="space-y-2 text-xs">
            {careers.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-xl bg-[#F8F7FC] p-3">
                <div>
                  <p className="font-semibold text-[#25213A]">{c.title}</p>
                  <p className="text-[#77738A]">{c.category}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setDeleteTarget({ type: 'careers', id: c.id, label: c.title })}>
                  <Trash2 className="h-4 w-4 text-[#DC2626]" />
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title={`Skills (${skills.length})`} />
          <div className="max-h-96 space-y-2 overflow-y-auto text-xs">
            {skills.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-xl bg-[#F8F7FC] p-2.5">
                <div>
                  <span className="font-semibold text-[#25213A]">{s.name}</span>{' '}
                  <Badge variant="neutral">{s.category}</Badge>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setDeleteTarget({ type: 'skills', id: s.id, label: s.name })}>
                  <Trash2 className="h-4 w-4 text-[#DC2626]" />
                </Button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Confirm Deletion"
        message={`Delete "${deleteTarget?.label}"?`}
        confirmLabel="Delete"
      />
    </DashboardLayout>
  );
}
