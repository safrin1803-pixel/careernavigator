import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Compass,
  FileSearch,
  FileText,
  Globe,
  GraduationCap,
  Layers,
  Mail,
  Map,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import api from '../../services/api';
import { Navbar } from '../../components/Navbar';
import { Footer } from '../../components/Footer';
import { Badge, Button, Card, Skeleton } from '../../components/ui';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Discover Yourself',
    description:
      'Complete our structured 8-dimension career assessment covering aptitude, reasoning, technical and personal strengths.',
    icon: ClipboardCheck,
  },
  {
    step: '02',
    title: 'Explore Career Opportunities',
    description:
      'Review transparent career suitability matches, required skills, qualifications, and side-by-side career comparisons.',
    icon: Compass,
  },
  {
    step: '03',
    title: 'Build Your Skills',
    description:
      'Follow milestone-based learning roadmaps and practice topic-level skill quizzes with instant explanations.',
    icon: Map,
  },
  {
    step: '04',
    title: 'Create Your Professional Resume',
    description:
      'Craft fact-grounded, ATS-aligned resumes with multiple templates, PDF export, and job description matching.',
    icon: FileText,
  },
  {
    step: '05',
    title: 'Start Your Career Journey',
    description:
      'Publish a customized personal portfolio, track readiness metrics, and explore curated internships and roles.',
    icon: Briefcase,
  },
];

const PLATFORM_FEATURES = [
  {
    title: 'Smart Career Assessment',
    desc: 'Weighted Python scoring engine across aptitude, reasoning, interests, and work preferences.',
    icon: ClipboardCheck,
  },
  {
    title: 'College & Fee Explorer',
    desc: 'Search colleges by state, city, or department and compare up to 3 institutions side by side.',
    icon: Building2,
  },
  {
    title: 'AI Resume Builder & PDF',
    desc: 'Multi-step editor with 4 templates and AI phrasing improvements strictly grounded in your facts.',
    icon: FileText,
  },
  {
    title: 'ATS Resume Analyzer',
    desc: 'Transparent keyword matching, section checks, readability tips, and file upload analysis.',
    icon: FileSearch,
  },
  {
    title: 'Job Description Matcher',
    desc: 'Extract JD requirements, compare against your profile, and generate tailored resume improvements.',
    icon: Target,
  },
  {
    title: 'Portfolio & Readiness',
    desc: 'Publish a public developer portfolio URL and track readiness across documented skill pillars.',
    icon: Globe,
  },
];

export function LandingPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);
  const [contactMsg, setContactMsg] = useState({ name: '', email: '', message: '' });
  const [contactSent, setContactSent] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get('/public/stats')
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch(() => {
        if (active) setData({ statistics: null, featured_careers: [], faqs: [] });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = data?.statistics;
  const featuredCareers = data?.featured_careers || [];
  const faqs = data?.faqs || [];

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactMsg.name || !contactMsg.email || !contactMsg.message) return;
    setContactSent(true);
    setContactMsg({ name: '', email: '', message: '' });
  };

  return (
    <div className="min-h-screen bg-[#F8F7FC] text-[#25213A]">
      <Navbar />

      {/* Hero Section */}
      <section className="border-b border-[#E6D6FF]/70 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-6">
            <Badge className="mb-4">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Powered Student Career Platform
            </Badge>
            <h1 className="font-heading text-3xl font-bold leading-tight tracking-tight text-[#25213A] sm:text-5xl">
              Your Future Starts With the Right Career.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[#77738A] sm:text-lg">
              Discover your strengths, explore career opportunities, develop industry-ready skills
              and build your professional future with CareerNavigator.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to="/register">
                <Button size="lg">
                  Start Your Career Journey
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/careers">
                <Button variant="secondary" size="lg">
                  Explore Career Paths
                </Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-6 text-xs font-medium text-[#77738A]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                Transparent scoring engine
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                Fact-grounded AI resume builder
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                PostgreSQL backed progress
              </span>
            </div>
          </div>

          {/* SaaS Dashboard Preview Visual */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-[#E6D6FF] bg-[#F8F7FC] p-4 shadow-card sm:p-6">
              <div className="mb-4 flex items-center justify-between border-b border-[#E6D6FF] pb-3">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-[#B58AE8]" />
                  <div className="h-3 w-3 rounded-full bg-[#E6D6FF]" />
                  <span className="ml-2 text-xs font-semibold text-[#452078]">
                    Student Career Workspace Preview
                  </span>
                </div>
                <Badge variant="success">Live Platform</Badge>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#E6D6FF]/80 bg-white p-3.5">
                  <p className="text-[11px] font-medium text-[#77738A]">Top Career Match</p>
                  <p className="mt-1 font-heading text-sm font-bold text-[#25213A]">
                    Full Stack Dev
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#7027C8]">Weighted Scoring</p>
                </div>
                <div className="rounded-2xl border border-[#E6D6FF]/80 bg-white p-3.5">
                  <p className="text-[11px] font-medium text-[#77738A]">Roadmap Progress</p>
                  <p className="mt-1 font-heading text-sm font-bold text-[#25213A]">
                    4 Structured Tiers
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#16A34A]">Beginner to Job Ready</p>
                </div>
                <div className="rounded-2xl border border-[#E6D6FF]/80 bg-white p-3.5">
                  <p className="text-[11px] font-medium text-[#77738A]">ATS & Job Match</p>
                  <p className="mt-1 font-heading text-sm font-bold text-[#25213A]">
                    PDF & DOCX Check
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#452078]">Keyword Gap Audit</p>
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-[#E6D6FF]/80 bg-white p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#25213A]">
                    Skill Readiness Breakdown
                  </span>
                  <span className="text-[11px] text-[#77738A]">Interactive Recharts View</span>
                </div>
                <div className="space-y-2.5">
                  {[
                    { label: 'Core Technical Skills', pct: '82%' },
                    { label: 'Roadmap Milestones', pct: '68%' },
                    { label: 'Resume & ATS Alignment', pct: '75%' },
                  ].map((bar) => (
                    <div key={bar.label}>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className="text-[#77738A]">{bar.label}</span>
                        <span className="font-semibold text-[#452078]">{bar.pct}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6D6FF]/60">
                        <div
                          className="h-full rounded-full bg-[#7027C8]"
                          style={{ width: bar.pct }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Real Database Statistics Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#7027C8]">
            Live Platform Catalog (Database Records)
          </p>
          <span className="text-xs text-[#77738A]">Queried live from PostgreSQL</span>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: 'Available Career Paths',
              value: stats?.career_paths,
              icon: Compass,
            },
            {
              label: 'Listed Colleges',
              value: stats?.listed_colleges,
              icon: Building2,
            },
            {
              label: 'Skills & Assessments',
              value: stats?.skills_and_assessments,
              icon: Award,
            },
            {
              label: 'Student Profiles',
              value: stats?.student_profiles,
              icon: Users,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.label} className="flex items-center gap-4" padding="p-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E6D6FF]/65 text-[#7027C8]">
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  {loading ? (
                    <Skeleton className="mb-1 h-7 w-14" />
                  ) : (
                    <p className="font-heading text-2xl font-bold text-[#25213A]">
                      {item.value ?? 0}
                    </p>
                  )}
                  <p className="text-xs font-medium text-[#77738A]">{item.label}</p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works (5 Steps) */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge className="mb-3">Guided Workflow</Badge>
            <h2 className="font-heading text-2xl font-bold text-[#25213A] sm:text-3xl">
              How CareerNavigator Works
            </h2>
            <p className="mt-2 text-sm text-[#77738A] sm:text-base">
              Five structured steps connecting self-discovery directly to job readiness.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-5">
            {HOW_IT_WORKS_STEPS.map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.step} padding="p-5" className="relative flex flex-col">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6D6FF]/70 text-[#7027C8]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-heading text-xs font-bold text-[#B58AE8]">{s.step}</span>
                  </div>
                  <h3 className="font-heading text-sm font-semibold text-[#25213A]">{s.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#77738A]">{s.description}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Career Paths */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge className="mb-2">Explore Roles</Badge>
            <h2 className="font-heading text-2xl font-bold text-[#25213A] sm:text-3xl">
              Featured Career Paths
            </h2>
            <p className="mt-1 text-sm text-[#77738A]">
              Database-driven career intelligence, required skills, and structured learning roadmaps.
            </p>
          </div>
          <Link to="/careers">
            <Button variant="secondary" size="sm">
              View All Careers
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} padding="p-5">
                <Skeleton className="mb-3 h-5 w-2/3" />
                <Skeleton className="mb-2 h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {featuredCareers.map((career) => (
              <Card key={career.id} padding="p-5" className="flex flex-col justify-between">
                <div>
                  <Badge variant="purple" className="mb-3">
                    {career.category}
                  </Badge>
                  <h3 className="font-heading text-base font-bold text-[#25213A]">{career.title}</h3>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#77738A]">
                    {career.overview}
                  </p>
                  <div className="mt-3">
                    <p className="text-[11px] font-semibold text-[#452078]">Key Skills</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {(career.skills || []).slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-[#F8F7FC] px-2 py-0.5 text-[11px] font-medium text-[#25213A]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="mt-3 text-[11px] text-[#77738A]">
                    <span className="font-semibold text-[#25213A]">Education: </span>
                    {career.required_qualifications}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-[#F8F7FC] pt-4">
                  <Link to={`/careers/${career.id}`} className="flex-1">
                    <Button size="sm" className="w-full">
                      Explore
                    </Button>
                  </Link>
                  <Link to={`/roadmaps?careerId=${career.id}`}>
                    <Button variant="secondary" size="sm">
                      Roadmap
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Platform Features */}
      <section id="features" className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge className="mb-3">All-in-One Suite</Badge>
            <h2 className="font-heading text-2xl font-bold text-[#25213A] sm:text-3xl">
              Everything Students Need for Employability
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <Card key={f.title} padding="p-6">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#E6D6FF]/70 text-[#7027C8]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-heading text-base font-semibold text-[#25213A]">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#77738A]">{f.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Resume Builder & Career Roadmap Previews */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <Card padding="p-7">
            <div className="mb-3 flex items-center gap-2 text-[#7027C8]">
              <FileText className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Resume Intelligence Preview
              </span>
            </div>
            <h3 className="font-heading text-xl font-bold text-[#25213A]">
              4 Professional Templates + Real PDF Export
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#77738A]">
              Switch seamlessly between Modern Professional, Minimal ATS-Friendly, Technical
              Developer, and Fresh Graduate layouts. AI enhancement refines wording strictly from
              your entered projects and achievements.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
              {[
                'Modern Professional',
                'Minimal ATS-Friendly',
                'Technical Developer',
                'Fresh Graduate',
              ].map((tpl) => (
                <div
                  key={tpl}
                  className="flex items-center gap-2 rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] px-3 py-2.5 font-medium text-[#452078]"
                >
                  <Layers className="h-4 w-4 text-[#7027C8]" />
                  {tpl}
                </div>
              ))}
            </div>
            <div className="mt-6">
              <Link to="/resume-builder">
                <Button size="sm">Open Resume Builder</Button>
              </Link>
            </div>
          </Card>

          <Card padding="p-7">
            <div className="mb-3 flex items-center gap-2 text-[#7027C8]">
              <Map className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Career Roadmap Preview
              </span>
            </div>
            <h3 className="font-heading text-xl font-bold text-[#25213A]">
              Progressive Learning Milestones From Beginner to Job Ready
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#77738A]">
              Each career provides curated topics, suggested projects, practice activities, and
              estimated learning hours with database-persisted progress tracking.
            </p>
            <div className="mt-5 space-y-2.5">
              {[
                { lvl: 'Beginner', desc: 'Core language syntax, Git basics, starter projects' },
                { lvl: 'Intermediate', desc: 'Modular APIs, databases, testing workflows' },
                { lvl: 'Advanced', desc: 'Security, architecture, capstone implementation' },
                { lvl: 'Job Ready', desc: 'ATS resume alignment, portfolio & mock prep' },
              ].map((row) => (
                <div
                  key={row.lvl}
                  className="flex items-center justify-between rounded-xl border border-[#E6D6FF]/70 bg-[#F8F7FC] px-3.5 py-2 text-xs"
                >
                  <span className="font-semibold text-[#452078]">{row.lvl}</span>
                  <span className="text-[#77738A]">{row.desc}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* Why CareerNavigator / About Us */}
      <section id="about" className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <Badge className="mb-3">Why CareerNavigator?</Badge>
              <h2 className="font-heading text-2xl font-bold text-[#25213A] sm:text-3xl">
                Built on Honesty, Transparency, and Reusable Student Data
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#77738A] sm:text-base">
                Students shouldn&apos;t have to re-enter their education, skills, and projects
                across five disconnected tools—or trust opaque black-box scores.
              </p>
              <ul className="mt-5 space-y-3 text-sm text-[#25213A]">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#7027C8]" />
                  <span>
                    Single centralized student profile shared across assessments, resumes, job
                    matching, and portfolios.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <BarChart3 className="mt-0.5 h-5 w-5 shrink-0 text-[#7027C8]" />
                  <span>
                    Documented scoring formulas for career suitability, ATS compatibility, and
                    readiness analysis.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Bot className="mt-0.5 h-5 w-5 shrink-0 text-[#7027C8]" />
                  <span>
                    AI assistance with resilient rule-based fallback and strict anti-fabrication
                    safeguards.
                  </span>
                </li>
              </ul>
            </div>

            <Card padding="p-6" className="bg-[#F8F7FC]">
              <h3 className="font-heading text-lg font-semibold text-[#25213A]">
                Frequently Asked Questions
              </h3>
              <div className="mt-4 space-y-3">
                {faqs.map((faq, idx) => (
                  <div
                    key={faq.question}
                    className="rounded-xl border border-[#E6D6FF] bg-white px-4 py-3"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                      className="flex w-full items-center justify-between text-left text-sm font-semibold text-[#25213A]"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#7027C8] transition-transform ${
                          openFaq === idx ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {openFaq === idx && (
                      <p className="mt-2 text-xs leading-relaxed text-[#77738A]">{faq.answer}</p>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <Card padding="p-8">
          <div className="text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6D6FF]/70 text-[#7027C8]">
              <Mail className="h-5 w-5" />
            </div>
            <h2 className="font-heading text-2xl font-bold text-[#25213A]">Contact Us</h2>
            <p className="mt-1 text-sm text-[#77738A]">
              Questions about CareerNavigator or institutional onboarding? Send us a message.
            </p>
          </div>

          {contactSent ? (
            <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-center text-sm text-[#16A34A]">
              Thank you for reaching out. Your inquiry has been recorded for demonstration review.
            </div>
          ) : (
            <form onSubmit={handleContactSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Your Full Name"
                value={contactMsg.name}
                onChange={(e) => setContactMsg((p) => ({ ...p, name: e.target.value }))}
                className="input-field"
              />
              <input
                type="email"
                required
                placeholder="Your Email Address"
                value={contactMsg.email}
                onChange={(e) => setContactMsg((p) => ({ ...p, email: e.target.value }))}
                className="input-field"
              />
              <textarea
                rows={3}
                required
                placeholder="How can we help?"
                value={contactMsg.message}
                onChange={(e) => setContactMsg((p) => ({ ...p, message: e.target.value }))}
                className="input-field sm:col-span-2"
              />
              <div className="sm:col-span-2 flex justify-end">
                <Button type="submit">Send Message</Button>
              </div>
            </form>
          )}
        </Card>
      </section>

      <Footer />
    </div>
  );
}
