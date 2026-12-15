import { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader, CardSkeleton } from '../../components/ui';

const INTEREST_OPTIONS = [
  'Software Development',
  'Data Science',
  'Artificial Intelligence',
  'Cybersecurity',
  'Cloud Computing',
  'Business and Management',
  'Design and Creativity',
  'Electronics and Hardware',
  'Finance and Analytics',
];

export function ProfilePage() {
  const [data, setData] = useState(null);
  const [careers, setCareers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    location: '',
    college_name: '',
    degree: '',
    department: '',
    graduation_year: 2026,
    headline: '',
    bio: '',
    linkedin_url: '',
    github_url: '',
    portfolio_url: '',
    target_career_id: '',
    interests: [],
    languages: [],
  });
  const [educations, setEducations] = useState([]);
  const [skills, setSkills] = useState([]);
  const [selectedSkillId, setSelectedSkillId] = useState('');
  const [langInput, setLangInput] = useState('');

  const toast = useToast();
  const { refreshUser } = useAuth();

  useEffect(() => {
    Promise.all([api.get('/students/profile'), api.get('/careers')])
      .then(([profRes, carRes]) => {
        const d = profRes.data;
        setData(d);
        setCareers(carRes.data.items || []);
        setForm({
          full_name: d.user.full_name || '',
          phone: d.profile.phone || '',
          location: d.profile.location || '',
          college_name: d.profile.college_name || '',
          degree: d.profile.degree || '',
          department: d.profile.department || '',
          graduation_year: d.profile.graduation_year || 2026,
          headline: d.profile.headline || '',
          bio: d.profile.bio || '',
          linkedin_url: d.profile.linkedin_url || '',
          github_url: d.profile.github_url || '',
          portfolio_url: d.profile.portfolio_url || '',
          target_career_id: d.profile.target_career_id || '',
          interests: d.profile.interests || [],
          languages: d.profile.languages || [],
        });
        setEducations(d.educations || []);
        setSkills(
          (d.skills || []).map((s) => ({
            skill_id: s.skill_id,
            name: s.name,
            proficiency_level: s.proficiency_level,
            status: s.status,
          }))
        );
      })
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const toggleInterest = (interest) => {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter((i) => i !== interest)
        : [...prev.interests, interest],
    }));
  };

  const addSkill = () => {
    if (!selectedSkillId) return;
    if (skills.some((s) => s.skill_id === selectedSkillId)) return;
    const found = data.available_skills.find((s) => s.id === selectedSkillId);
    if (!found) return;
    setSkills((prev) => [
      ...prev,
      { skill_id: found.id, name: found.name, proficiency_level: 3, status: 'in_progress' },
    ]);
    setSelectedSkillId('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        graduation_year: form.graduation_year ? Number(form.graduation_year) : null,
        target_career_id: form.target_career_id || null,
        educations: educations.map((ed) => ({
          degree: ed.degree,
          department: ed.department || null,
          institution: ed.institution,
          graduation_year: ed.graduation_year ? Number(ed.graduation_year) : null,
          cgpa_or_percentage: ed.cgpa_or_percentage || null,
          relevant_coursework: ed.relevant_coursework || null,
        })),
        skills: skills.map((s) => ({
          skill_id: s.skill_id,
          proficiency_level: Number(s.proficiency_level),
          status: s.status,
        })),
      };
      const res = await api.put('/students/profile', payload);
      setData(res.data);
      await refreshUser();
      toast.success('Student profile updated and synced across CareerNavigator.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="My Profile">
        <CardSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Centralized Student Profile"
      subtitle="Update once — reused across career recommendations, resumes, job matching, and portfolios"
    >
      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader
            title="Personal & Academic Details"
            subtitle={`Profile Completion: ${data?.profile?.profile_completion || 0}%`}
            action={<Badge variant="purple">{data?.user?.email}</Badge>}
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Full Name</label>
              <input
                className="input-field"
                value={form.full_name}
                onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Phone</label>
              <input
                className="input-field"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Location</label>
              <input
                className="input-field"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                placeholder="City, State"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">College / University</label>
              <input
                className="input-field"
                value={form.college_name}
                onChange={(e) => setForm((p) => ({ ...p, college_name: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Degree</label>
              <input
                className="input-field"
                value={form.degree}
                onChange={(e) => setForm((p) => ({ ...p, degree: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Department</label>
              <input
                className="input-field"
                value={form.department}
                onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Graduation Year</label>
              <input
                type="number"
                className="input-field"
                value={form.graduation_year}
                onChange={(e) => setForm((p) => ({ ...p, graduation_year: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Target Career Path</label>
              <select
                className="input-field"
                value={form.target_career_id}
                onChange={(e) => setForm((p) => ({ ...p, target_career_id: e.target.value }))}
              >
                <option value="">Select target career...</option>
                {careers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Professional Headline</label>
              <input
                className="input-field"
                value={form.headline}
                onChange={(e) => setForm((p) => ({ ...p, headline: e.target.value }))}
                placeholder="e.g. Final-Year CS Student & Full Stack Builder"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="mb-1 block text-xs font-semibold">Bio / Career Objective</label>
              <textarea
                rows={3}
                className="input-field"
                value={form.bio}
                onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">LinkedIn URL</label>
              <input
                className="input-field"
                value={form.linkedin_url}
                onChange={(e) => setForm((p) => ({ ...p, linkedin_url: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">GitHub URL</label>
              <input
                className="input-field"
                value={form.github_url}
                onChange={(e) => setForm((p) => ({ ...p, github_url: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Portfolio URL</label>
              <input
                className="input-field"
                value={form.portfolio_url}
                onChange={(e) => setForm((p) => ({ ...p, portfolio_url: e.target.value }))}
              />
            </div>
          </div>
        </Card>

        {/* Interests & Languages */}
        <Card>
          <CardHeader title="Career Domain Interests & Languages" />
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((interest) => {
              const selected = form.interests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() => toggleInterest(interest)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    selected
                      ? 'border-[#7027C8] bg-[#7027C8] text-white'
                      : 'border-[#E6D6FF] bg-[#F8F7FC] text-[#452078] hover:bg-[#E6D6FF]/50'
                  }`}
                >
                  {interest}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <input
              className="input-field max-w-xs"
              placeholder="Add spoken language (e.g. English)"
              value={langInput}
              onChange={(e) => setLangInput(e.target.value)}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                if (langInput.trim() && !form.languages.includes(langInput.trim())) {
                  setForm((p) => ({ ...p, languages: [...p.languages, langInput.trim()] }));
                  setLangInput('');
                }
              }}
            >
              Add Language
            </Button>
            {form.languages.map((lang) => (
              <Badge key={lang} variant="neutral">
                {lang}
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, languages: p.languages.filter((l) => l !== lang) }))
                  }
                  className="ml-1 text-[#DC2626]"
                >
                  &times;
                </button>
              </Badge>
            ))}
          </div>
        </Card>

        {/* Skills */}
        <Card>
          <CardHeader title="Skills & Proficiency" subtitle="Used in career matching and readiness" />
          <div className="mb-4 flex flex-wrap gap-2">
            <select
              className="input-field max-w-xs"
              value={selectedSkillId}
              onChange={(e) => setSelectedSkillId(e.target.value)}
            >
              <option value="">Select skill to add...</option>
              {(data?.available_skills || []).map((sk) => (
                <option key={sk.id} value={sk.id}>
                  {sk.name} ({sk.category})
                </option>
              ))}
            </select>
            <Button variant="secondary" size="sm" onClick={addSkill}>
              <Plus className="h-4 w-4" /> Add Skill
            </Button>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {skills.map((s, idx) => (
              <div
                key={s.skill_id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] p-3"
              >
                <span className="text-xs font-semibold text-[#25213A]">{s.name}</span>
                <div className="flex items-center gap-2">
                  <select
                    className="rounded-lg border border-[#E6D6FF] bg-white px-2 py-1 text-xs"
                    value={s.proficiency_level}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setSkills((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, proficiency_level: val } : item))
                      );
                    }}
                  >
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <option key={lvl} value={lvl}>
                        Level {lvl}/5
                      </option>
                    ))}
                  </select>
                  <select
                    className="rounded-lg border border-[#E6D6FF] bg-white px-2 py-1 text-xs"
                    value={s.status}
                    onChange={(e) => {
                      const st = e.target.value;
                      setSkills((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, status: st } : item))
                      );
                    }}
                  >
                    <option value="in_progress">Learning</option>
                    <option value="completed">Completed</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setSkills((prev) => prev.filter((_, i) => i !== idx))}
                    className="rounded p-1 text-[#DC2626] hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Education Records */}
        <Card>
          <CardHeader
            title="Education History"
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setEducations((prev) => [
                    ...prev,
                    {
                      degree: '',
                      department: '',
                      institution: '',
                      graduation_year: 2026,
                      cgpa_or_percentage: '',
                      relevant_coursework: '',
                    },
                  ])
                }
              >
                <Plus className="h-4 w-4" /> Add Education
              </Button>
            }
          />
          <div className="space-y-4">
            {educations.map((ed, idx) => (
              <div key={idx} className="grid gap-3 rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] p-4 sm:grid-cols-3">
                <input
                  className="input-field"
                  placeholder="Degree (e.g. B.Tech)"
                  value={ed.degree}
                  required
                  onChange={(e) =>
                    setEducations((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, degree: e.target.value } : item))
                    )
                  }
                />
                <input
                  className="input-field"
                  placeholder="Department"
                  value={ed.department || ''}
                  onChange={(e) =>
                    setEducations((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, department: e.target.value } : item))
                    )
                  }
                />
                <input
                  className="input-field"
                  placeholder="Institution"
                  value={ed.institution}
                  required
                  onChange={(e) =>
                    setEducations((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, institution: e.target.value } : item))
                    )
                  }
                />
                <input
                  type="number"
                  className="input-field"
                  placeholder="Graduation Year"
                  value={ed.graduation_year || ''}
                  onChange={(e) =>
                    setEducations((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, graduation_year: e.target.value } : item
                      )
                    )
                  }
                />
                <input
                  className="input-field"
                  placeholder="CGPA or Percentage"
                  value={ed.cgpa_or_percentage || ''}
                  onChange={(e) =>
                    setEducations((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, cgpa_or_percentage: e.target.value } : item
                      )
                    )
                  }
                />
                <div className="flex items-center gap-2">
                  <input
                    className="input-field"
                    placeholder="Relevant Coursework"
                    value={ed.relevant_coursework || ''}
                    onChange={(e) =>
                      setEducations((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, relevant_coursework: e.target.value } : item
                        )
                      )
                    }
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEducations((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4 text-[#DC2626]" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" loading={saving} size="lg">
            <Save className="h-4 w-4" />
            Save Centralized Profile
          </Button>
        </div>
      </form>
    </DashboardLayout>
  );
}
