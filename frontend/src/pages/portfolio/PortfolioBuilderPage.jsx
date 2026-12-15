import { useEffect, useState } from 'react';
import { Copy, ExternalLink, Globe, Lock, Save } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader, CardSkeleton } from '../../components/ui';

const PORTFOLIO_TEMPLATES = ['Modern Developer', 'Minimal Professional', 'Creative Portfolio'];

export function PortfolioBuilderPage() {
  const [portfolioId, setPortfolioId] = useState(null);
  const [isPublished, setIsPublished] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    slug: '',
    template_name: 'Modern Developer',
    theme_color: '#7027C8',
    hero_title: '',
    hero_subtitle: '',
    about_me: '',
    visibility_settings: {
      show_email: false,
      show_location: true,
      show_education: true,
      show_skills: true,
      show_projects: true,
      show_experience: true,
      show_certifications: true,
      show_contact_links: true,
    },
    content: {
      skills: [],
      projects: [],
      education: [],
      experience: [],
      certifications: [],
      achievements: [],
      contact: {},
    },
  });
  const toast = useToast();

  useEffect(() => {
    api
      .get('/portfolios/me')
      .then((res) => {
        if (res.data.exists) {
          const p = res.data.portfolio;
          setPortfolioId(p.id);
          setIsPublished(p.is_published);
          setForm({
            slug: p.slug,
            template_name: p.template_name,
            theme_color: p.theme_color,
            hero_title: p.hero_title,
            hero_subtitle: p.hero_subtitle || '',
            about_me: p.about_me || '',
            visibility_settings: p.visibility_settings || {},
            content: p.content || {},
          });
        } else {
          const d = res.data.draft;
          setForm({
            slug: d.slug,
            template_name: d.template_name,
            theme_color: d.theme_color,
            hero_title: d.hero_title,
            hero_subtitle: d.hero_subtitle || '',
            about_me: d.about_me || '',
            visibility_settings: d.visibility_settings || {},
            content: d.content || {},
          });
        }
      })
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = portfolioId
        ? await api.put(`/portfolios/${portfolioId}`, form)
        : await api.post('/portfolios', form);
      setPortfolioId(res.data.id);
      setForm((p) => ({ ...p, slug: res.data.slug }));
      toast.success('Portfolio saved!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async () => {
    if (!portfolioId) {
      toast.warning('Save your portfolio first before publishing.');
      return;
    }
    try {
      const res = await api.post(`/portfolios/${portfolioId}/publish`, {
        is_published: !isPublished,
      });
      setIsPublished(res.data.is_published);
      toast.success(
        res.data.is_published
          ? 'Portfolio is now live at your public URL!'
          : 'Portfolio unpublished and set to private.'
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const publicUrl = `${window.location.origin}/p/${form.slug}`;

  const copyUrl = () => {
    navigator.clipboard.writeText(publicUrl);
    toast.success('Shareable portfolio URL copied!');
  };

  if (loading) {
    return (
      <DashboardLayout title="Personal Portfolio Generator">
        <CardSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Personal Portfolio Generator"
      subtitle="Build, customize visibility, and publish a shareable portfolio from your student data"
    >
      <Card className="mb-6" padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Badge variant={isPublished ? 'success' : 'neutral'}>
              {isPublished ? 'Published Publicly' : 'Private Draft'}
            </Badge>
            {isPublished && (
              <div className="flex items-center gap-2 text-xs">
                <code className="rounded-lg bg-[#F8F7FC] px-2.5 py-1 text-[#452078]">
                  /p/{form.slug}
                </code>
                <Button variant="ghost" size="sm" onClick={copyUrl}>
                  <Copy className="h-3.5 w-3.5" /> Copy Link
                </Button>
                <a
                  href={`/p/${form.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#7027C8] hover:underline"
                >
                  Open <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>
          <Button
            variant={isPublished ? 'secondary' : 'primary'}
            size="sm"
            onClick={handleTogglePublish}
          >
            {isPublished ? <Lock className="h-4 w-4" /> : <Globe className="h-4 w-4" />}
            {isPublished ? 'Unpublish Portfolio' : 'Publish Portfolio'}
          </Button>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-12">
        <form onSubmit={handleSave} className="space-y-5 xl:col-span-6">
          <Card>
            <CardHeader title="Portfolio Settings & Theme" />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Public URL Slug *</label>
                <input
                  className="input-field"
                  required
                  value={form.slug}
                  onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Template</label>
                <select
                  className="input-field"
                  value={form.template_name}
                  onChange={(e) => setForm((p) => ({ ...p, template_name: e.target.value }))}
                >
                  {PORTFOLIO_TEMPLATES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Hero Title *</label>
                <input
                  className="input-field"
                  required
                  value={form.hero_title}
                  onChange={(e) => setForm((p) => ({ ...p, hero_title: e.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Accent Color</label>
                <input
                  type="color"
                  className="h-10 w-full rounded-xl border border-[#E6D6FF] bg-white p-1"
                  value={form.theme_color}
                  onChange={(e) => setForm((p) => ({ ...p, theme_color: e.target.value }))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Hero Subtitle</label>
                <input
                  className="input-field"
                  value={form.hero_subtitle}
                  onChange={(e) => setForm((p) => ({ ...p, hero_subtitle: e.target.value }))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">About Me</label>
                <textarea
                  rows={3}
                  className="input-field"
                  value={form.about_me}
                  onChange={(e) => setForm((p) => ({ ...p, about_me: e.target.value }))}
                />
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Public Privacy Controls"
              subtitle="Choose which profile details appear publicly when published"
            />
            <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
              {[
                ['show_email', 'Display Email Address'],
                ['show_location', 'Display City / Location'],
                ['show_contact_links', 'Display LinkedIn & GitHub'],
                ['show_skills', 'Display Technical Skills'],
                ['show_projects', 'Display Projects'],
                ['show_education', 'Display Education'],
                ['show_experience', 'Display Experience'],
                ['show_certifications', 'Display Certifications'],
              ].map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-2 rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] px-3 py-2 font-medium text-[#25213A]"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(form.visibility_settings[key])}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        visibility_settings: {
                          ...p.visibility_settings,
                          [key]: e.target.checked,
                        },
                      }))
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
          </Card>

          <Button type="submit" loading={saving} className="w-full">
            <Save className="h-4 w-4" /> Save Portfolio Changes
          </Button>
        </form>

        {/* Live Preview */}
        <div className="xl:col-span-6">
          <Card padding="p-0" className="overflow-hidden">
            <div
              className="p-6 text-white"
              style={{ backgroundColor: form.theme_color || '#7027C8' }}
            >
              <p className="text-[11px] uppercase tracking-wider opacity-80">
                {form.template_name} Preview
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold">{form.hero_title}</h2>
              <p className="mt-1 text-sm opacity-90">{form.hero_subtitle}</p>
            </div>
            <div className="space-y-4 p-6 text-xs">
              {form.about_me && (
                <div>
                  <h4 className="font-heading text-sm font-bold text-[#25213A]">About Me</h4>
                  <p className="mt-1 leading-relaxed text-[#77738A]">{form.about_me}</p>
                </div>
              )}
              {form.visibility_settings.show_skills && form.content.skills?.length > 0 && (
                <div>
                  <h4 className="font-heading text-sm font-bold text-[#25213A]">Skills</h4>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {form.content.skills.map((sk) => (
                      <Badge key={sk}>{sk}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {form.visibility_settings.show_education && form.content.education?.length > 0 && (
                <div>
                  <h4 className="font-heading text-sm font-bold text-[#25213A]">Education</h4>
                  {form.content.education.map((ed, i) => (
                    <p key={i} className="mt-1 text-[#77738A]">
                      <strong>{ed.degree}</strong> — {ed.institution}
                    </p>
                  ))}
                </div>
              )}
              {form.visibility_settings.show_projects && form.content.projects?.length > 0 && (
                <div>
                  <h4 className="font-heading text-sm font-bold text-[#25213A]">Projects</h4>
                  {form.content.projects.map((pr, i) => (
                    <div key={i} className="mt-2 rounded-xl bg-[#F8F7FC] p-3">
                      <p className="font-semibold text-[#25213A]">{pr.name}</p>
                      <p className="text-[#77738A]">{pr.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
