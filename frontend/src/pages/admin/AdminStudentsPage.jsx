import { useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader, ConfirmDialog } from '../../components/ui';

export function AdminStudentsPage() {
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [confirmTarget, setConfirmTarget] = useState(null);
  const toast = useToast();

  const fetchStudents = async (p = page) => {
    try {
      const res = await api.get('/admin/students', { params: { q: q || undefined, page: p, page_size: 10 } });
      setStudents(res.data.items || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    fetchStudents(page);
  }, [page]);

  const handleToggleStatus = async () => {
    if (!confirmTarget) return;
    try {
      await api.patch(`/admin/students/${confirmTarget.id}/status`, {
        is_active: !confirmTarget.is_active,
      });
      setStudents((prev) =>
        prev.map((s) =>
          s.id === confirmTarget.id ? { ...s, is_active: !confirmTarget.is_active } : s
        )
      );
      toast.success('Student status updated.');
      setConfirmTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const exportCsv = async () => {
    try {
      const res = await api.get('/admin/students/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'students_report.csv';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="Student Management" subtitle="Search, review, and export registered student accounts">
      <Card className="mb-6" padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#77738A]" />
              <input
                className="input-field pl-9"
                placeholder="Search by name or email..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <Button onClick={() => { setPage(1); fetchStudents(1); }}>Search</Button>
          </div>
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download className="h-4 w-4" /> Export CSV Report
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader title={`Registered Students (${total})`} />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6D6FF] text-[#77738A]">
                <th className="py-2.5 pr-4">Name</th>
                <th className="py-2.5 pr-4">Email</th>
                <th className="py-2.5 pr-4">College / Degree</th>
                <th className="py-2.5 pr-4">Profile</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8F7FC]">
              {students.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 pr-4 font-semibold text-[#25213A]">{s.full_name}</td>
                  <td className="py-3 pr-4 text-[#77738A]">{s.email}</td>
                  <td className="py-3 pr-4 text-[#77738A]">
                    {s.degree || '—'} {s.college_name ? `@ ${s.college_name}` : ''}
                  </td>
                  <td className="py-3 pr-4">{s.profile_completion}%</td>
                  <td className="py-3 pr-4">
                    <Badge variant={s.is_active ? 'success' : 'error'}>
                      {s.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="py-3">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setConfirmTarget(s)}
                    >
                      {s.is_active ? 'Deactivate' : 'Activate'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center justify-between text-xs">
          <span className="text-[#77738A]">Page {page}</span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button variant="secondary" size="sm" disabled={page * 10 >= total} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleToggleStatus}
        title="Change Account Status"
        message={`Are you sure you want to ${confirmTarget?.is_active ? 'deactivate' : 'activate'} ${confirmTarget?.full_name}?`}
        confirmLabel="Confirm"
      />
    </DashboardLayout>
  );
}
