import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Compass, GitCompare, Search } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Navbar } from '../../components/Navbar';
import { Badge, Button, Card, CardSkeleton, EmptyState, Modal } from '../../components/ui';

export function CareerExplorerPage() {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [careers, setCareers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [skillFilter, setSkillFilter] = useState('');
  const [compareIds, setCompareIds] = useState([]);
  const [compareResult, setCompareResult] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCareers = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.q = search.trim();
      if (category !== 'All') params.category = category;
      if (skillFilter.trim()) params.skill = skillFilter.trim();
      const res = await api.get('/careers', { params });
      setCareers(res.data.items || []);
      setCategories(res.data.categories || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCareers();
    if (isAuthenticated) {
      api
        .get('/students/profile')
        .then((res) => {
          const ids = (res.data.saved_items || [])
            .filter((s) => s.item_type === 'career')
            .map((s) => s.item_id);
          setSavedIds(new Set(ids));
        })
        .catch(() => {});
    }
  }, [category, isAuthenticated]);

  const toggleBookmark = async (careerId) => {
    if (!isAuthenticated) {
      toast.info('Please sign in to bookmark careers.');
      return;
    }
    try {
      if (savedIds.has(careerId)) {
        await api.delete(`/students/saved-items/career/${careerId}`);
        setSavedIds((prev) => {
          const n = new Set(prev);
          n.delete(careerId);
          return n;
        });
        toast.info('Career removed from bookmarks.');
      } else {
        await api.post('/students/saved-items', { item_type: 'career', item_id: careerId });
        setSavedIds((prev) => new Set(prev).add(careerId));
        toast.success('Career bookmarked!');
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const toggleCompare = (careerId) => {
    setCompareIds((prev) => {
      if (prev.includes(careerId)) return prev.filter((id) => id !== careerId);
      if (prev.length >= 3) {
        toast.warning('You can compare up to 3 careers at once.');
        return prev;
      }
      return [...prev, careerId];
    });
  };

  const runCompare = async () => {
    try {
      const res = await api.post('/careers/compare', { career_ids: compareIds });
      setCompareResult(res.data.careers || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const content = (
    <div className="space-y-6">
      <Card padding="p-5">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#77738A]" />
            <input
              className="input-field pl-9"
              placeholder="Search careers by title or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <input
            className="input-field"
            placeholder="Filter by skill (e.g. Python, SQL)"
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
          />
          <Button onClick={fetchCareers}>Apply Filters</Button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {['All', ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                category === cat
                  ? 'bg-[#7027C8] text-white'
                  : 'bg-[#F8F7FC] text-[#77738A] hover:bg-[#E6D6FF]/50 hover:text-[#452078]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </Card>

      {compareIds.length >= 2 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#7027C8]/40 bg-[#E6D6FF]/40 px-5 py-3">
          <span className="text-xs font-semibold text-[#452078]">
            {compareIds.length} careers selected for side-by-side comparison
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setCompareIds([])}>
              Clear
            </Button>
            <Button size="sm" onClick={runCompare}>
              <GitCompare className="h-4 w-4" /> Compare Now
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : careers.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No careers matched your filters"
          description="Try clearing your search keyword or selecting All categories."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch('');
                setSkillFilter('');
                setCategory('All');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {careers.map((career) => {
            const isSaved = savedIds.has(career.id);
            const isComparing = compareIds.includes(career.id);
            return (
              <Card key={career.id} padding="p-5" className="flex flex-col justify-between">
                <div>
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <Badge>{career.category}</Badge>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => toggleCompare(career.id)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                          isComparing
                            ? 'bg-[#7027C8] text-white'
                            : 'bg-[#F8F7FC] text-[#77738A] hover:bg-[#E6D6FF]/60'
                        }`}
                      >
                        {isComparing ? 'Selected' : 'Compare'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleBookmark(career.id)}
                        className={`rounded-lg p-1.5 ${
                          isSaved
                            ? 'bg-[#E6D6FF] text-[#7027C8]'
                            : 'text-[#77738A] hover:bg-[#F8F7FC]'
                        }`}
                        aria-label="Bookmark career"
                      >
                        <Bookmark className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-heading text-lg font-bold text-[#25213A]">{career.title}</h3>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#77738A]">
                    {career.overview}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(career.technical_skills || []).slice(0, 5).map((sk) => (
                      <span
                        key={sk.id}
                        className="rounded-md bg-[#F8F7FC] px-2 py-0.5 text-[11px] font-medium text-[#25213A]"
                      >
                        {sk.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex gap-2 border-t border-[#F8F7FC] pt-4">
                  <Link to={`/careers/${career.id}`} className="flex-1">
                    <Button size="sm" className="w-full">
                      View Details
                    </Button>
                  </Link>
                  <Link to={`/roadmaps?careerId=${career.id}`}>
                    <Button variant="secondary" size="sm">
                      Roadmap
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(compareResult)}
        onClose={() => setCompareResult(null)}
        title="Side-by-Side Career Comparison"
        maxWidth="max-w-4xl"
      >
        {compareResult && (
          <div className="grid gap-4 md:grid-cols-3">
            {compareResult.map((c) => (
              <div key={c.id} className="rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] p-4 text-xs">
                <Badge className="mb-2">{c.category}</Badge>
                <h4 className="font-heading text-base font-bold text-[#25213A]">{c.title}</h4>
                <p className="mt-2 text-[#77738A]">{c.overview}</p>
                <p className="mt-3 font-semibold text-[#452078]">Core Skills:</p>
                <ul className="mt-1 list-disc pl-4 text-[#25213A]">
                  {(c.technical_skills || []).slice(0, 6).map((s) => (
                    <li key={s.id}>{s.name}</li>
                  ))}
                </ul>
                <p className="mt-3 font-semibold text-[#452078]">Qualifications:</p>
                <p className="mt-0.5 text-[#77738A]">{c.required_qualifications}</p>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );

  if (isAuthenticated) {
    return (
      <DashboardLayout
        title="Career Explorer"
        subtitle="Search, filter, bookmark, and compare database-driven career paths"
      >
        {content}
      </DashboardLayout>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7FC]">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="font-heading text-3xl font-bold text-[#25213A]">Explore Career Paths</h1>
          <p className="mt-1 text-sm text-[#77738A]">
            Discover industry skill requirements, qualifications, and structured roadmaps.
          </p>
        </div>
        {content}
      </div>
    </div>
  );
}
