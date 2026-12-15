import { useEffect, useState } from 'react';
import { Bookmark, Building2, ExternalLink, GitCompare, MapPin, Search } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Navbar } from '../../components/Navbar';
import { Badge, Button, Card, CardSkeleton, EmptyState, Modal } from '../../components/ui';

export function CollegeExplorerPage() {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [colleges, setColleges] = useState([]);
  const [filters, setFilters] = useState({ states: [], cities: [] });
  const [q, setQ] = useState('');
  const [stateFilter, setStateFilter] = useState('All');
  const [cityFilter, setCityFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [savedIds, setSavedIds] = useState(new Set());
  const [compareIds, setCompareIds] = useState([]);
  const [compareData, setCompareData] = useState(null);
  const [selectedCollege, setSelectedCollege] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchColleges = async () => {
    setLoading(true);
    try {
      const params = {};
      if (q.trim()) params.q = q.trim();
      if (stateFilter !== 'All') params.state = stateFilter;
      if (cityFilter !== 'All') params.city = cityFilter;
      if (departmentFilter.trim()) params.department = departmentFilter.trim();
      if (courseFilter.trim()) params.course = courseFilter.trim();
      const res = await api.get('/colleges', { params });
      setColleges(res.data.items || []);
      setFilters(res.data.filters || { states: [], cities: [] });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchColleges();
    if (isAuthenticated) {
      api
        .get('/students/profile')
        .then((res) => {
          const ids = (res.data.saved_items || [])
            .filter((s) => s.item_type === 'college')
            .map((s) => s.item_id);
          setSavedIds(new Set(ids));
        })
        .catch(() => {});
    }
  }, [stateFilter, cityFilter, isAuthenticated]);

  const toggleSave = async (collegeId) => {
    if (!isAuthenticated) {
      toast.info('Sign in to bookmark favorite colleges.');
      return;
    }
    try {
      if (savedIds.has(collegeId)) {
        await api.delete(`/students/saved-items/college/${collegeId}`);
        setSavedIds((prev) => {
          const n = new Set(prev);
          n.delete(collegeId);
          return n;
        });
      } else {
        await api.post('/students/saved-items', { item_type: 'college', item_id: collegeId });
        setSavedIds((prev) => new Set(prev).add(collegeId));
        toast.success('College saved to your favorites!');
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const toggleCompare = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) {
        toast.warning('You can compare up to 3 colleges.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const runCompare = async () => {
    try {
      const res = await api.post('/colleges/compare', { college_ids: compareIds });
      setCompareData(res.data.colleges || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const body = (
    <div className="space-y-6">
      <Card padding="p-5">
        <div className="grid gap-3 md:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#77738A]" />
            <input
              className="input-field pl-9"
              placeholder="Search college name..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <select
            className="input-field"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
          >
            <option value="All">All States</option>
            {filters.states.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            className="input-field"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
          >
            <option value="All">All Cities</option>
            {filters.cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <Button onClick={fetchColleges}>Search</Button>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <input
            className="input-field"
            placeholder="Filter by department (e.g. Computer Science)"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
          />
          <input
            className="input-field"
            placeholder="Filter by course (e.g. B.Tech, B.Des)"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
          />
        </div>
      </Card>

      {compareIds.length >= 2 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#7027C8]/40 bg-[#E6D6FF]/40 px-5 py-3">
          <span className="text-xs font-semibold text-[#452078]">
            {compareIds.length} colleges selected for comparison (max 3)
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setCompareIds([])}>
              Clear
            </Button>
            <Button size="sm" onClick={runCompare}>
              <GitCompare className="h-4 w-4" /> Compare Colleges
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : colleges.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No colleges found"
          description="Try broadening your city, state, or department filters."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {colleges.map((col) => {
            const isSaved = savedIds.has(col.id);
            const isComparing = compareIds.includes(col.id);
            const minTuition = col.fees?.length
              ? Math.min(...col.fees.map((f) => f.tuition_fee_annual))
              : null;
            return (
              <Card key={col.id} padding="p-6" className="flex flex-col justify-between">
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <Badge variant={col.is_verified ? 'success' : 'warning'}>
                      {col.data_label}
                    </Badge>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleCompare(col.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          isComparing
                            ? 'bg-[#7027C8] text-white'
                            : 'bg-[#F8F7FC] text-[#77738A] hover:bg-[#E6D6FF]/60'
                        }`}
                      >
                        {isComparing ? 'Comparing' : 'Compare'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSave(col.id)}
                        className={`rounded-lg p-1.5 ${
                          isSaved ? 'bg-[#E6D6FF] text-[#7027C8]' : 'text-[#77738A] hover:bg-[#F8F7FC]'
                        }`}
                        aria-label="Save college"
                      >
                        <Bookmark className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <h3 className="font-heading text-lg font-bold text-[#25213A]">{col.name}</h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#77738A]">
                    <MapPin className="h-3.5 w-3.5 text-[#7027C8]" />
                    {col.city}, {col.state}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#77738A]">{col.overview}</p>

                  <div className="mt-4 space-y-2 rounded-xl bg-[#F8F7FC] p-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#77738A]">Departments</span>
                      <span className="font-semibold text-[#25213A]">
                        {col.departments?.length || 0} listed
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#77738A]">Annual Tuition (from)</span>
                      <span className="font-semibold text-[#7027C8]">
                        {minTuition !== null ? `INR ${minTuition.toLocaleString()}` : 'Not listed'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#F8F7FC] pt-4">
                  <Button size="sm" onClick={() => setSelectedCollege(col)}>
                    View Departments & Fees
                  </Button>
                  {col.website && (
                    <a
                      href={col.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#7027C8] hover:underline"
                    >
                      Website <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* College Detail Modal */}
      <Modal
        isOpen={Boolean(selectedCollege)}
        onClose={() => setSelectedCollege(null)}
        title={selectedCollege?.name || 'College Details'}
        maxWidth="max-w-3xl"
      >
        {selectedCollege && (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1 text-xs">
            <Badge variant={selectedCollege.is_verified ? 'success' : 'warning'}>
              {selectedCollege.data_label}
            </Badge>
            <p className="text-[#77738A]">{selectedCollege.overview}</p>
            <div className="grid gap-3 rounded-xl bg-[#F8F7FC] p-3.5 sm:grid-cols-2">
              <div>
                <p className="font-semibold text-[#452078]">Eligibility Criteria</p>
                <p className="mt-1 text-[#77738A]">{selectedCollege.eligibility_criteria}</p>
              </div>
              <div>
                <p className="font-semibold text-[#452078]">Admission Process</p>
                <p className="mt-1 text-[#77738A]">{selectedCollege.admission_info}</p>
              </div>
            </div>
            <div>
              <p className="mb-2 font-heading text-sm font-semibold text-[#25213A]">
                Departments & Courses
              </p>
              <div className="space-y-2">
                {selectedCollege.departments.map((d) => (
                  <div key={d.id} className="rounded-xl border border-[#E6D6FF] p-3">
                    <div className="flex justify-between font-semibold text-[#25213A]">
                      <span>
                        {d.name} ({d.degree_type})
                      </span>
                      <span className="text-[#7027C8]">{d.duration_years} Years</span>
                    </div>
                    <p className="mt-1 text-[#77738A]">
                      Courses: {(d.courses_offered || []).join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 font-heading text-sm font-semibold text-[#25213A]">
                Fee Structure Breakdown
              </p>
              <div className="space-y-2">
                {selectedCollege.fees.map((f) => (
                  <div key={f.id} className="rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] p-3">
                    <div className="flex justify-between font-semibold text-[#25213A]">
                      <span>{f.program_name}</span>
                      <span>{f.academic_year}</span>
                    </div>
                    <p className="mt-1 text-[#77738A]">
                      Tuition: {f.currency} {f.tuition_fee_annual.toLocaleString()} | Hostel:{' '}
                      {f.hostel_fee_annual ? `${f.currency} ${f.hostel_fee_annual.toLocaleString()}` : 'N/A'}{' '}
                      | Other:{' '}
                      {f.other_fees_annual ? `${f.currency} ${f.other_fees_annual.toLocaleString()}` : 'N/A'}
                    </p>
                    {f.notes && <p className="mt-1 text-[11px] text-[#77738A]">{f.notes}</p>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* College Comparison Modal */}
      <Modal
        isOpen={Boolean(compareData)}
        onClose={() => setCompareData(null)}
        title="College Side-by-Side Comparison"
        maxWidth="max-w-4xl"
      >
        {compareData && (
          <div className="grid gap-4 md:grid-cols-3">
            {compareData.map((col) => (
              <div key={col.id} className="rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] p-4 text-xs">
                <Badge variant={col.is_verified ? 'success' : 'warning'} className="mb-2">
                  {col.data_label}
                </Badge>
                <h4 className="font-heading text-sm font-bold text-[#25213A]">{col.name}</h4>
                <p className="mt-1 text-[#77738A]">
                  {col.city}, {col.state}
                </p>
                <p className="mt-3 font-semibold text-[#452078]">Programs & Fees:</p>
                <ul className="mt-1 space-y-1 text-[#25213A]">
                  {col.fees.map((f) => (
                    <li key={f.id}>
                      {f.program_name}: {f.currency} {f.tuition_fee_annual.toLocaleString()}/yr
                    </li>
                  ))}
                </ul>
                <p className="mt-3 font-semibold text-[#452078]">Eligibility:</p>
                <p className="mt-0.5 text-[#77738A]">{col.eligibility_criteria}</p>
                <p className="mt-3 font-semibold text-[#452078]">Placement Disclosure:</p>
                <p className="mt-0.5 text-[#77738A]">{col.placement_info || 'Not provided'}</p>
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
        title="College & Department Explorer"
        subtitle="Explore courses, fee structures, and compare up to three institutions"
      >
        {body}
      </DashboardLayout>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7FC]">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="font-heading text-3xl font-bold text-[#25213A]">
            College & Department Explorer
          </h1>
          <p className="mt-1 text-sm text-[#77738A]">
            Search colleges by location, department, and compare tuition and eligibility.
          </p>
        </div>
        {body}
      </div>
    </div>
  );
}
