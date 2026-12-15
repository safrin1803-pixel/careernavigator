import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Globe, Mail, MapPin } from 'lucide-react';
import api from '../../services/api';
import { Badge, Card, CardSkeleton } from '../../components/ui';

export function PublicPortfolioPage() {
  const { slug } = useParams();
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    api
      .get(`/portfolios/public/${slug}`)
      .then((res) => setPortfolio(res.data))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl p-8">
        <CardSkeleton />
      </div>
    );
  }

  if (notFound || !portfolio) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7FC] p-6">
        <Card className="max-w-md text-center" padding="p-8">
          <Globe className="mx-auto mb-3 h-10 w-10 text-[#7027C8]" />
          <h1 className="font-heading text-xl font-bold text-[#25213A]">Portfolio Unavailable</h1>
          <p className="mt-2 text-sm text-[#77738A]">
            This portfolio does not exist or has not been published by its owner.
          </p>
          <Link to="/" className="mt-5 inline-block text-sm font-semibold text-[#7027C8] hover:underline">
            Return to CareerNavigator
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7FC]">
      <header
        className="px-4 py-16 text-white sm:px-6"
        style={{ backgroundColor: portfolio.theme_color || '#7027C8' }}
      >
        <div className="mx-auto max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-wider opacity-80">
            {portfolio.template_name}
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">
            {portfolio.hero_title}
          </h1>
          {portfolio.hero_subtitle && (
            <p className="mt-2 text-base opacity-90">{portfolio.hero_subtitle}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-4 text-xs opacity-90">
            {portfolio.contact?.location && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {portfolio.contact.location}
              </span>
            )}
            {portfolio.contact?.email && (
              <span className="flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" /> {portfolio.contact.email}
              </span>
            )}
            {portfolio.contact?.github_url && (
              <a href={portfolio.contact.github_url} target="_blank" rel="noreferrer" className="underline">
                GitHub
              </a>
            )}
            {portfolio.contact?.linkedin_url && (
              <a href={portfolio.contact.linkedin_url} target="_blank" rel="noreferrer" className="underline">
                LinkedIn
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
        {portfolio.about_me && (
          <Card>
            <h2 className="font-heading text-lg font-bold text-[#25213A]">About Me</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#77738A]">{portfolio.about_me}</p>
          </Card>
        )}

        {portfolio.skills?.length > 0 && (
          <Card>
            <h2 className="font-heading text-lg font-bold text-[#25213A]">Technical Skills</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {portfolio.skills.map((s) => (
                <Badge key={s}>{s}</Badge>
              ))}
            </div>
          </Card>
        )}

        {portfolio.projects?.length > 0 && (
          <Card>
            <h2 className="font-heading text-lg font-bold text-[#25213A]">Projects</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {portfolio.projects.map((pr, idx) => (
                <div key={idx} className="rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] p-4">
                  <h3 className="font-heading text-sm font-bold text-[#25213A]">{pr.name}</h3>
                  <p className="mt-1 text-xs text-[#77738A]">{pr.description}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {portfolio.education?.length > 0 && (
          <Card>
            <h2 className="font-heading text-lg font-bold text-[#25213A]">Education</h2>
            <div className="mt-3 space-y-2 text-sm">
              {portfolio.education.map((ed, idx) => (
                <div key={idx} className="rounded-xl bg-[#F8F7FC] p-3">
                  <p className="font-semibold text-[#25213A]">
                    {ed.degree} {ed.department ? `in ${ed.department}` : ''}
                  </p>
                  <p className="text-xs text-[#77738A]">
                    {ed.institution} {ed.graduation_year ? `• Class of ${ed.graduation_year}` : ''}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        )}
      </main>
    </div>
  );
}
