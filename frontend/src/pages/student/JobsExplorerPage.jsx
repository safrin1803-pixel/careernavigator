import { useEffect, useState } from 'react';
import { Bookmark, Briefcase, ExternalLink, MapPin, Search } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardSkeleton, EmptyState } from '../../components/ui';

export function JobsExplorerPage() {
  const [jobs, setJobs] = useState([]);
  const [filters, setFilters] = useState({ domains: [], experience_levels: [] });
  const [savedIds, setSavedIds] = useState(new Set());
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [domainFilter, setDomainFilter] = useState('All');
  const [skillFilter, setSkillFilter] = useState('');
  const [expFilter, setExpFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const params = {};
      if (q.trim()) params.q = q.trim();
      if (typeFilter !== 'All') params.opportunity_type = typeFilter;
      if (domainFilter !== 'All') params.domain = domainFilter;
      if (skillFilter.trim()) params.skill = skillFilter.trim();
      if (expFilter !== 'All') params.experience_level = expFilter;
      const res = await api.get('/jobs', { params });
      setJobs(res.data.items || []);
      setFilters(res.data.filters || { domains: [], experience_levels: [] });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
    api
      .get('/students/profile')
      .then((res) => {
        const ids = (res.data.saved_items || [])
          .filter((s) => s.item_type === 'job')
          .map((s) => s.item_id);
        setSavedIds(new Set(ids));
      })
      .catch(() => {});
  }, [typeFilter, domainFilter, expFilter]);

  const toggleSave = async (jobId) => {
    try {
      if (savedIds.has(jobId)) {
        await api.delete(`/students/saved-items/job/${jobId}`);
        setSavedIds((prev) => {
          const n = new Set(prev);
          n.delete(jobId);
          return n;
        });
      } else {
        await api.post('/students/saved-items', { item_type: 'job', item_id: jobId });
        setSavedIds((prev) => new Set(prev).add(jobId));
        toast.success('Opportunity saved!');
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Job & Internship Explorer"
      subtitle="Explore curated student opportunities (sample demonstration listings clearly labeled)"
    >
      <Card className="mb-6" padding="p-5">
        <div className="grid gap-3 md:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#77738A]" />
            <input
              className="input-field pl-9"
              placeholder="Search role, organization..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <select
            className="input-field"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="All">Jobs & Internships</option>
            <option value="Internship">Internships</option>
            <option value="Job">Full-Time Jobs</option>
          </select>
          <select
            className="input-field"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
          >
            <option value="All">All Domains</option>
            {filters.domains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <Button onClick={fetchJobs}>Search</Button>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <input
            className="input-field"
            placeholder="Filter by required skill (e.g. Python, React)"
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
          />
          <select
            className="input-field"
            value={expFilter}
            onChange={(e) => setExpFilter(e.target.value)}
          >
            <option value="All">All Experience Levels</option>
            {filters.experience_levels.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No opportunities match your filters"
          description="Try clearing your search or skill filter."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {jobs.map((job) => {
            const isSaved = savedIds.has(job.id);
            return (
              <Card key={job.id} padding="p-5" className="flex flex-col justify-between">
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge>{job.opportunity_type}</Badge>
                      <Badge variant={job.is_verified ? 'success' : 'warning'}>
                        {job.data_label}
                      </Badge>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSave(job.id)}
                      className={`rounded-lg p-1.5 ${
                        isSaved ? 'bg-[#E6D6FF] text-[#7027C8]' : 'text-[#77738A] hover:bg-[#F8F7FC]'
                      }`}
                    >
                      <Bookmark className="h-4 w-4" />
                    </button>
                  </div>

                  <h3 className="font-heading text-lg font-bold text-[#25213A]">{job.title}</h3>
                  <p className="mt-0.5 text-xs font-semibold text-[#452078]">{job.organization}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#77738A]">
                    <MapPin className="h-3.5 w-3.5 text-[#7027C8]" />
                    {job.location} &middot; {job.experience_level}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#77738A]">{job.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(job.required_skills || []).map((sk) => (
                      <span
                        key={sk}
                        className="rounded-md bg-[#F8F7FC] px-2 py-0.5 text-[11px] font-medium text-[#25213A]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#F8F7FC] pt-3">
                  <span className="text-[11px] text-[#77738A]">{job.domain}</span>
                  <a href={job.application_url} target="_blank" rel="noreferrer">
                    <Button size="sm" variant="secondary">
                      Apply Link <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </a>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
