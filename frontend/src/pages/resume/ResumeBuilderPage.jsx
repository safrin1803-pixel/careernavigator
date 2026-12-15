import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileText,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader, CardSkeleton, ConfirmDialog } from '../../components/ui';

const TEMPLATES = [
  'Modern Professional',
  'Minimal ATS-Friendly',
  'Technical Developer',
  'Fresh Graduate',
];

const STEPS = [
  '1. Personal',
  '2. Education',
  '3. Skills',
  '4. Projects',
  '5. Experience',
  '6. Certifications',
  '7. Additional',
];

export function ResumeBuilderPage() {
  const [resumes, setResumes] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [aiTips, setAiTips] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [form, setForm] = useState({
    title: '',
    target_role: '',
    template_name: 'Modern Professional',
    summary_text: '',
    content: {
      personal: {},
      education: [],
      skills: {
        programming_languages: [],
        frameworks: [],
        databases: [],
        developer_tools: [],
        other_technical: [],
        soft_skills: [],
      },
      projects: [],
      experience: [],
      certifications: [],
      additional: { languages: [], interests: [], volunteer: '', publications: '' },
    },
    section_order: [],
  });

  const toast = useToast();

  const loadResumeIntoForm = (r) => {
    setActiveId(r.id);
    setForm({
      title: r.title,
      target_role: r.target_role || '',
      template_name: r.template_name || 'Modern Professional',
      summary_text: r.summary_text || '',
      content: r.content || {},
      section_order: r.sections || [],
    });
  };

  const fetchResumes = async () => {
    setLoading(true);
    try {
      const res = await api.get('/resumes');
      const items = res.data.items || [];
      setResumes(items);
      if (items.length > 0) {
        loadResumeIntoForm(items[0]);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  const createNewResume = async () => {
    try {
      const res = await api.post('/resumes', {
        title: `Resume ${resumes.length + 1}`,
        target_role: 'Full Stack Developer',
        template_name: 'Modern Professional',
      });
      setResumes((prev) => [res.data, ...prev]);
      loadResumeIntoForm(res.data);
      setAiTips(null);
      toast.success('New resume created and pre-filled from your centralized profile!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const saveResume = async () => {
    if (!activeId) return;
    setSaving(true);
    try {
      const res = await api.put(`/resumes/${activeId}`, form);
      setResumes((prev) => prev.map((r) => (r.id === res.data.id ? res.data : r)));
      loadResumeIntoForm(res.data);
      toast.success('Resume saved!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAiPolish = async () => {
    if (!activeId) return;
    setGenerating(true);
    try {
      await api.put(`/resumes/${activeId}`, form);
      const res = await api.post(`/resumes/${activeId}/generate`);
      const updated = res.data.resume;
      setResumes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      loadResumeIntoForm(updated);
      setAiTips(res.data.ai_assistance);
      toast.success('Resume content polished using your provided facts!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!activeId) return;
    try {
      await api.put(`/resumes/${activeId}`, form);
      const res = await api.get(`/resumes/${activeId}/download`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${form.title || 'resume'}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('PDF downloaded!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/resumes/${deleteTarget.id}`);
      const remaining = resumes.filter((r) => r.id !== deleteTarget.id);
      setResumes(remaining);
      if (remaining.length > 0) loadResumeIntoForm(remaining[0]);
      else setActiveId('');
      setDeleteTarget(null);
      toast.info('Resume deleted.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const updatePersonal = (field, val) => {
    setForm((p) => ({
      ...p,
      content: { ...p.content, personal: { ...(p.content.personal || {}), [field]: val } },
    }));
  };

  const updateSkillsGroup = (key, csv) => {
    const arr = csv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setForm((p) => ({
      ...p,
      content: { ...p.content, skills: { ...(p.content.skills || {}), [key]: arr } },
    }));
  };

  const moveSection = (idx, dir) => {
    const list = [...form.section_order];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    [list[idx], list[target]] = [list[target], list[idx]];
    setForm((p) => ({
      ...p,
      section_order: list.map((s, i) => ({ ...s, order_index: i + 1 })),
    }));
  };

  const personal = form.content.personal || {};
  const skills = form.content.skills || {};
  const projects = form.content.projects || [];
  const educations = form.content.education || [];
  const experiences = form.content.experience || [];
  const certifications = form.content.certifications || [];
  const additional = form.content.additional || {};

  if (loading) {
    return (
      <DashboardLayout title="AI Resume Builder">
        <CardSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="AI-Assisted Resume Builder"
      subtitle="Multi-step resume editor, fact-preserving AI wording polish, 4 templates & PDF export"
    >
      {/* Top Toolbar */}
      <Card className="mb-6" padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="input-field max-w-xs"
              value={activeId}
              onChange={(e) => {
                const found = resumes.find((r) => r.id === e.target.value);
                if (found) loadResumeIntoForm(found);
              }}
            >
              {resumes.length === 0 && <option value="">No resumes yet</option>}
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.completion_score}%)
                </option>
              ))}
            </select>
            <Button variant="secondary" size="sm" onClick={createNewResume}>
              <Plus className="h-4 w-4" /> New Resume
            </Button>
            {activeId && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDeleteTarget({ id: activeId, title: form.title })}
              >
                <Trash2 className="h-4 w-4 text-[#DC2626]" />
              </Button>
            )}
          </div>

          {activeId && (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="subtle" size="sm" onClick={handleAiPolish} loading={generating}>
                <Sparkles className="h-4 w-4" /> AI Polish Content
              </Button>
              <Button variant="secondary" size="sm" onClick={saveResume} loading={saving}>
                <Save className="h-4 w-4" /> Save
              </Button>
              <Button size="sm" onClick={handleDownloadPdf}>
                <Download className="h-4 w-4" /> Download PDF
              </Button>
            </div>
          )}
        </div>
      </Card>

      {!activeId ? (
        <Card className="text-center" padding="p-10">
          <FileText className="mx-auto mb-3 h-10 w-10 text-[#7027C8]" />
          <h3 className="font-heading text-lg font-bold">Create Your First Resume</h3>
          <p className="mt-1 text-sm text-[#77738A]">
            We automatically pre-fill your contact, education, and skills from your student profile.
          </p>
          <Button className="mt-5" onClick={createNewResume}>
            <Plus className="h-4 w-4" /> Create Resume From Profile
          </Button>
        </Card>
      ) : (
        <div className="grid gap-6 xl:grid-cols-12">
          {/* Left Column: Multi-step Editor */}
          <div className="space-y-5 xl:col-span-7">
            <Card padding="p-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Resume Title</label>
                  <input
                    className="input-field"
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Target Job Role</label>
                  <input
                    className="input-field"
                    value={form.target_role}
                    onChange={(e) => setForm((p) => ({ ...p, target_role: e.target.value }))}
                    placeholder="e.g. Full Stack Developer"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Template</label>
                  <select
                    className="input-field"
                    value={form.template_name}
                    onChange={(e) => setForm((p) => ({ ...p, template_name: e.target.value }))}
                  >
                    {TEMPLATES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-1 block text-xs font-semibold">Professional Summary</label>
                <textarea
                  rows={3}
                  className="input-field"
                  value={form.summary_text}
                  onChange={(e) => setForm((p) => ({ ...p, summary_text: e.target.value }))}
                  placeholder="Write a concise summary or click AI Polish Content above..."
                />
              </div>
            </Card>

            {aiTips && (
              <Card padding="p-4" className="border-[#7027C8]/40 bg-[#F8F7FC]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#452078]">
                    AI Assistance Notes ({aiTips.mode})
                  </span>
                  <Badge variant="purple">Fact-Grounded</Badge>
                </div>
                {aiTips.suggested_keywords?.length > 0 && (
                  <p className="mt-2 text-xs text-[#25213A]">
                    <strong>Relevant keywords to consider (if you have them): </strong>
                    {aiTips.suggested_keywords.join(', ')}
                  </p>
                )}
                {aiTips.missing_prompts?.length > 0 && (
                  <ul className="mt-2 list-disc pl-4 text-xs text-[#F59E0B]">
                    {aiTips.missing_prompts.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                )}
              </Card>
            )}

            {/* Step Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {STEPS.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(idx)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                    step === idx
                      ? 'bg-[#7027C8] text-white'
                      : 'border border-[#E6D6FF] bg-white text-[#452078] hover:bg-[#F8F7FC]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <Card padding="p-6">
              {step === 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    ['full_name', 'Full Name'],
                    ['email', 'Email'],
                    ['phone', 'Phone'],
                    ['location', 'Location'],
                    ['linkedin_url', 'LinkedIn URL'],
                    ['github_url', 'GitHub URL'],
                    ['portfolio_url', 'Portfolio URL'],
                  ].map(([k, lbl]) => (
                    <div key={k}>
                      <label className="mb-1 block text-xs font-semibold">{lbl}</label>
                      <input
                        className="input-field"
                        value={personal[k] || ''}
                        onChange={(e) => updatePersonal(k, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <h4 className="font-heading text-sm font-semibold">Education</h4>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          content: {
                            ...p.content,
                            education: [
                              ...educations,
                              { degree: '', department: '', institution: '', graduation_year: 2026, cgpa_or_percentage: '', relevant_coursework: '' },
                            ],
                          },
                        }))
                      }
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Education
                    </Button>
                  </div>
                  {educations.map((ed, idx) => (
                    <div key={idx} className="grid gap-2.5 rounded-xl bg-[#F8F7FC] p-3.5 sm:grid-cols-2">
                      <input
                        className="input-field"
                        placeholder="Degree"
                        value={ed.degree || ''}
                        onChange={(e) => {
                          const next = [...educations];
                          next[idx] = { ...ed, degree: e.target.value };
                          setForm((p) => ({ ...p, content: { ...p.content, education: next } }));
                        }}
                      />
                      <input
                        className="input-field"
                        placeholder="Department"
                        value={ed.department || ''}
                        onChange={(e) => {
                          const next = [...educations];
                          next[idx] = { ...ed, department: e.target.value };
                          setForm((p) => ({ ...p, content: { ...p.content, education: next } }));
                        }}
                      />
                      <input
                        className="input-field"
                        placeholder="Institution"
                        value={ed.institution || ''}
                        onChange={(e) => {
                          const next = [...educations];
                          next[idx] = { ...ed, institution: e.target.value };
                          setForm((p) => ({ ...p, content: { ...p.content, education: next } }));
                        }}
                      />
                      <input
                        className="input-field"
                        placeholder="CGPA / Percentage"
                        value={ed.cgpa_or_percentage || ''}
                        onChange={(e) => {
                          const next = [...educations];
                          next[idx] = { ...ed, cgpa_or_percentage: e.target.value };
                          setForm((p) => ({ ...p, content: { ...p.content, education: next } }));
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3">
                  <p className="text-xs text-[#77738A]">Enter comma-separated skills per group.</p>
                  {[
                    ['programming_languages', 'Programming Languages'],
                    ['frameworks', 'Frameworks & Libraries'],
                    ['databases', 'Databases'],
                    ['developer_tools', 'Developer Tools'],
                    ['other_technical', 'Other Technical Skills'],
                    ['soft_skills', 'Soft Skills'],
                  ].map(([k, lbl]) => (
                    <div key={k}>
                      <label className="mb-1 block text-xs font-semibold">{lbl}</label>
                      <input
                        className="input-field"
                        value={(skills[k] || []).join(', ')}
                        onChange={(e) => updateSkillsGroup(k, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <h4 className="font-heading text-sm font-semibold">Projects</h4>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          content: {
                            ...p.content,
                            projects: [
                              ...projects,
                              { name: '', description: '', technologies: [], responsibilities: [], achievements: '', github_link: '', demo_link: '' },
                            ],
                          },
                        }))
                      }
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Project
                    </Button>
                  </div>
                  {projects.map((proj, idx) => (
                    <div key={idx} className="space-y-2.5 rounded-xl bg-[#F8F7FC] p-3.5">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          className="input-field"
                          placeholder="Project Name"
                          value={proj.name || ''}
                          onChange={(e) => {
                            const next = [...projects];
                            next[idx] = { ...proj, name: e.target.value };
                            setForm((p) => ({ ...p, content: { ...p.content, projects: next } }));
                          }}
                        />
                        <input
                          className="input-field"
                          placeholder="Technologies (comma-separated)"
                          value={(proj.technologies || []).join(', ')}
                          onChange={(e) => {
                            const next = [...projects];
                            next[idx] = {
                              ...proj,
                              technologies: e.target.value.split(',').map((x) => x.trim()).filter(Boolean),
                            };
                            setForm((p) => ({ ...p, content: { ...p.content, projects: next } }));
                          }}
                        />
                      </div>
                      <textarea
                        rows={2}
                        className="input-field"
                        placeholder="Short factual description"
                        value={proj.description || ''}
                        onChange={(e) => {
                          const next = [...projects];
                          next[idx] = { ...proj, description: e.target.value };
                          setForm((p) => ({ ...p, content: { ...p.content, projects: next } }));
                        }}
                      />
                      <textarea
                        rows={2}
                        className="input-field"
                        placeholder="Responsibilities (one bullet per line)"
                        value={(proj.responsibilities || []).join('\n')}
                        onChange={(e) => {
                          const next = [...projects];
                          next[idx] = { ...proj, responsibilities: e.target.value.split('\n') };
                          setForm((p) => ({ ...p, content: { ...p.content, projects: next } }));
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <h4 className="font-heading text-sm font-semibold">Experience & Internships</h4>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          content: {
                            ...p.content,
                            experience: [
                              ...experiences,
                              { organization: '', position: '', duration: '', responsibilities: [], achievements: '' },
                            ],
                          },
                        }))
                      }
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Experience
                    </Button>
                  </div>
                  {experiences.map((ex, idx) => (
                    <div key={idx} className="space-y-2.5 rounded-xl bg-[#F8F7FC] p-3.5">
                      <div className="grid gap-2 sm:grid-cols-3">
                        <input
                          className="input-field"
                          placeholder="Position"
                          value={ex.position || ''}
                          onChange={(e) => {
                            const next = [...experiences];
                            next[idx] = { ...ex, position: e.target.value };
                            setForm((p) => ({ ...p, content: { ...p.content, experience: next } }));
                          }}
                        />
                        <input
                          className="input-field"
                          placeholder="Organization"
                          value={ex.organization || ''}
                          onChange={(e) => {
                            const next = [...experiences];
                            next[idx] = { ...ex, organization: e.target.value };
                            setForm((p) => ({ ...p, content: { ...p.content, experience: next } }));
                          }}
                        />
                        <input
                          className="input-field"
                          placeholder="Duration"
                          value={ex.duration || ''}
                          onChange={(e) => {
                            const next = [...experiences];
                            next[idx] = { ...ex, duration: e.target.value };
                            setForm((p) => ({ ...p, content: { ...p.content, experience: next } }));
                          }}
                        />
                      </div>
                      <textarea
                        rows={2}
                        className="input-field"
                        placeholder="Responsibilities (one bullet per line)"
                        value={(ex.responsibilities || []).join('\n')}
                        onChange={(e) => {
                          const next = [...experiences];
                          next[idx] = { ...ex, responsibilities: e.target.value.split('\n') };
                          setForm((p) => ({ ...p, content: { ...p.content, experience: next } }));
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}

              {step === 5 && (
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <h4 className="font-heading text-sm font-semibold">Certifications & Awards</h4>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          content: {
                            ...p.content,
                            certifications: [
                              ...certifications,
                              { title: '', issuer: '', issue_date: '', credential_url: '' },
                            ],
                          },
                        }))
                      }
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Certification
                    </Button>
                  </div>
                  {certifications.map((c, idx) => (
                    <div key={idx} className="grid gap-2 rounded-xl bg-[#F8F7FC] p-3.5 sm:grid-cols-3">
                      <input
                        className="input-field"
                        placeholder="Title"
                        value={c.title || ''}
                        onChange={(e) => {
                          const next = [...certifications];
                          next[idx] = { ...c, title: e.target.value };
                          setForm((p) => ({ ...p, content: { ...p.content, certifications: next } }));
                        }}
                      />
                      <input
                        className="input-field"
                        placeholder="Issuing Organization"
                        value={c.issuer || ''}
                        onChange={(e) => {
                          const next = [...certifications];
                          next[idx] = { ...c, issuer: e.target.value };
                          setForm((p) => ({ ...p, content: { ...p.content, certifications: next } }));
                        }}
                      />
                      <input
                        className="input-field"
                        placeholder="Issue Date"
                        value={c.issue_date || ''}
                        onChange={(e) => {
                          const next = [...certifications];
                          next[idx] = { ...c, issue_date: e.target.value };
                          setForm((p) => ({ ...p, content: { ...p.content, certifications: next } }));
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}

              {step === 6 && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Languages (comma-separated)</label>
                    <input
                      className="input-field"
                      value={(additional.languages || []).join(', ')}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          content: {
                            ...p.content,
                            additional: {
                              ...additional,
                              languages: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                            },
                          },
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Volunteer Activities</label>
                    <input
                      className="input-field"
                      value={additional.volunteer || ''}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          content: {
                            ...p.content,
                            additional: { ...additional, volunteer: e.target.value },
                          },
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Publications (if any)</label>
                    <input
                      className="input-field"
                      value={additional.publications || ''}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          content: {
                            ...p.content,
                            additional: { ...additional, publications: e.target.value },
                          },
                        }))
                      }
                    />
                  </div>
                </div>
              )}
            </Card>

            {/* Section Reordering */}
            <Card padding="p-5">
              <CardHeader title="Reorder Resume Sections" subtitle="Toggle visibility or adjust order" />
              <div className="space-y-2">
                {form.section_order.map((sec, idx) => (
                  <div
                    key={sec.section_key}
                    className="flex items-center justify-between rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] px-3 py-2 text-xs"
                  >
                    <label className="flex items-center gap-2 font-medium text-[#25213A]">
                      <input
                        type="checkbox"
                        checked={sec.is_visible}
                        onChange={(e) => {
                          const next = [...form.section_order];
                          next[idx] = { ...sec, is_visible: e.target.checked };
                          setForm((p) => ({ ...p, section_order: next }));
                        }}
                      />
                      {sec.section_title}
                    </label>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => moveSection(idx, -1)} className="rounded p-1 hover:bg-white">
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => moveSection(idx, 1)} className="rounded p-1 hover:bg-white">
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Right Column: Live Template Preview */}
          <div className="xl:col-span-5">
            <Card className="sticky top-20" padding="p-6">
              <div className="mb-3 flex items-center justify-between border-b border-[#F8F7FC] pb-2">
                <span className="text-xs font-semibold text-[#77738A]">
                  Live Preview ({form.template_name})
                </span>
                <Badge variant="purple">{form.target_role || 'General'}</Badge>
              </div>

              <div
                className={`rounded-xl border border-[#E6D6FF] bg-white p-6 text-xs leading-relaxed ${
                  form.template_name === 'Technical Developer' ? 'font-mono text-[11px]' : ''
                }`}
              >
                <div
                  className={`border-b pb-3 ${
                    form.template_name === 'Minimal ATS-Friendly'
                      ? 'border-[#25213A]'
                      : 'border-[#7027C8]'
                  }`}
                >
                  <h2
                    className={`font-heading text-lg font-bold ${
                      form.template_name === 'Minimal ATS-Friendly'
                        ? 'text-[#25213A]'
                        : 'text-[#7027C8]'
                    }`}
                  >
                    {personal.full_name || 'Your Name'}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#77738A]">
                    {[personal.email, personal.phone, personal.location].filter(Boolean).join(' • ')}
                  </p>
                </div>

                {form.summary_text && (
                  <div className="mt-3">
                    <h4 className="font-bold uppercase tracking-wider text-[#452078]">Summary</h4>
                    <p className="mt-1 text-[#25213A]">{form.summary_text}</p>
                  </div>
                )}

                {educations.length > 0 && (
                  <div className="mt-3">
                    <h4 className="font-bold uppercase tracking-wider text-[#452078]">Education</h4>
                    {educations.map((ed, i) => (
                      <p key={i} className="mt-1 text-[#25213A]">
                        <strong>{ed.degree}</strong> {ed.department ? `(${ed.department})` : ''} —{' '}
                        {ed.institution} {ed.cgpa_or_percentage ? `| ${ed.cgpa_or_percentage}` : ''}
                      </p>
                    ))}
                  </div>
                )}

                {Object.values(skills).some((arr) => arr?.length > 0) && (
                  <div className="mt-3">
                    <h4 className="font-bold uppercase tracking-wider text-[#452078]">Skills</h4>
                    <p className="mt-1 text-[#25213A]">
                      {Object.values(skills).flat().filter(Boolean).join(', ')}
                    </p>
                  </div>
                )}

                {projects.length > 0 && (
                  <div className="mt-3">
                    <h4 className="font-bold uppercase tracking-wider text-[#452078]">Projects</h4>
                    {projects.map((pr, i) => (
                      <div key={i} className="mt-1.5">
                        <p className="font-semibold text-[#25213A]">{pr.name}</p>
                        <p className="text-[#77738A]">{pr.description}</p>
                      </div>
                    ))}
                  </div>
                )}

                {experiences.length > 0 && (
                  <div className="mt-3">
                    <h4 className="font-bold uppercase tracking-wider text-[#452078]">Experience</h4>
                    {experiences.map((ex, i) => (
                      <div key={i} className="mt-1.5">
                        <p className="font-semibold text-[#25213A]">
                          {ex.position} — {ex.organization} ({ex.duration})
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Resume"
        message={`Delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Resume"
      />
    </DashboardLayout>
  );
}
