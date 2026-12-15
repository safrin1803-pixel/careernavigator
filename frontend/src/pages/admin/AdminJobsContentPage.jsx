import { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader, ConfirmDialog } from '../../components/ui';

export function AdminJobsContentPage() {
  const [jobs, setJobs] = useState([]);
  const [faqsJson, setFaqsJson] = useState('[]');
  const [deleteId, setDeleteId] = useState(null);
  const [jobForm, setJobForm] = useState({
    title: '',
    organization: '',
    opportunity_type: 'Internship',
    domain: 'Software Development',
    experience_level: 'Entry Level / Student',
    location: 'Remote',
    description: '',
    skills_csv: '',
    application_url: 'https://example.com/apply',
    is_verified: false,
    data_label: 'Demonstration Sample Listing',
  });
  const toast = useToast();

  const loadAll = async () => {
    try {
      const [jRes, cRes] = await Promise.all([api.get('/jobs'), api.get('/admin/contents')]);
      setJobs(jRes.data.items || []);
      const faqs = (cRes.data.items || []).find((x) => x.key === 'faqs');
      if (faqs) setFaqsJson(JSON.stringify(faqs.content?.items || [], null, 2));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const createJob = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/jobs', {
        title: jobForm.title,
        organization: jobForm.organization,
        opportunity_type: jobForm.opportunity_type,
        domain: jobForm.domain,
        experience_level: jobForm.experience_level,
        location: jobForm.location,
        description: jobForm.description,
        required_skills: jobForm.skills_csv.split(',').map((s) => s.trim()).filter(Boolean),
        application_url: jobForm.application_url,
        is_verified: jobForm.is_verified,
        data_label: jobForm.data_label,
        is_active: true,
      });
      setJobForm({ ...jobForm, title: '', organization: '', description: '', skills_csv: '' });
      await loadAll();
      toast.success('Job listing created.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const saveFaqs = async () => {
    try {
      const parsed = JSON.parse(faqsJson);
      await api.put('/admin/contents/faqs', {
        title: 'Frequently Asked Questions',
        content: { items: parsed },
      });
      toast.success('Platform FAQ content updated.');
    } catch (err) {
      toast.error('Invalid JSON format or update failed.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/admin/jobs/${deleteId}`);
      setJobs((prev) => prev.filter((j) => j.id !== deleteId));
      setDeleteId(null);
      toast.info('Opportunity deleted.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="Jobs & Platform Content" subtitle="Manage verified/sample job listings and landing page FAQs">
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Add Job / Internship Listing" />
          <form onSubmit={createJob} className="space-y-3 text-xs">
            <input className="input-field" required placeholder="Role Title" value={jobForm.title} onChange={(e) => setJobForm((p) => ({ ...p, title: e.target.value }))} />
            <div className="grid grid-cols-2 gap-2">
              <input className="input-field" required placeholder="Organization" value={jobForm.organization} onChange={(e) => setJobForm((p) => ({ ...p, organization: e.target.value }))} />
              <select className="input-field" value={jobForm.opportunity_type} onChange={(e) => setJobForm((p) => ({ ...p, opportunity_type: e.target.value }))}>
                <option value="Internship">Internship</option>
                <option value="Job">Job</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input className="input-field" required placeholder="Domain" value={jobForm.domain} onChange={(e) => setJobForm((p) => ({ ...p, domain: e.target.value }))} />
              <input className="input-field" required placeholder="Location" value={jobForm.location} onChange={(e) => setJobForm((p) => ({ ...p, location: e.target.value }))} />
            </div>
            <input className="input-field" placeholder="Required Skills (comma-separated)" value={jobForm.skills_csv} onChange={(e) => setJobForm((p) => ({ ...p, skills_csv: e.target.value }))} />
            <textarea rows={2} className="input-field" required placeholder="Description" value={jobForm.description} onChange={(e) => setJobForm((p) => ({ ...p, description: e.target.value }))} />
            <input className="input-field" required placeholder="Application URL" value={jobForm.application_url} onChange={(e) => setJobForm((p) => ({ ...p, application_url: e.target.value }))} />
            <Button type="submit" size="sm"><Plus className="h-4 w-4" /> Add Listing</Button>
          </form>
        </Card>

        <Card>
          <CardHeader title="Platform FAQ Content (JSON)" action={<Button size="sm" onClick={saveFaqs}><Save className="h-4 w-4" /> Save FAQs</Button>} />
          <textarea
            rows={12}
            className="input-field font-mono text-[11px]"
            value={faqsJson}
            onChange={(e) => setFaqsJson(e.target.value)}
          />
        </Card>
      </div>

      <Card>
        <CardHeader title={`Listed Opportunities (${jobs.length})`} />
        <div className="space-y-2.5 text-xs">
          {jobs.map((j) => (
            <div key={j.id} className="flex items-center justify-between rounded-xl bg-[#F8F7FC] p-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#25213A]">{j.title}</span>
                  <Badge>{j.opportunity_type}</Badge>
                  <Badge variant={j.is_verified ? 'success' : 'warning'}>{j.data_label}</Badge>
                </div>
                <p className="text-[#77738A]">{j.organization} &middot; {j.location}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setDeleteId(j.id)}>
                <Trash2 className="h-4 w-4 text-[#DC2626]" />
              </Button>
            </div>
          ))}
        </div>
      </Card>

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        title="Delete Listing"
        message="Remove this job/internship opportunity?"
        confirmLabel="Delete"
      />
    </DashboardLayout>
  );
}
