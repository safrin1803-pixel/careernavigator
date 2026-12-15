import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader, ConfirmDialog } from '../../components/ui';

export function AdminCollegesPage() {
  const [colleges, setColleges] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [collegeForm, setCollegeForm] = useState({
    name: '',
    city: '',
    state: '',
    overview: '',
    eligibility_criteria: '10+2 with qualifying subjects',
    admission_info: 'Merit / entrance exam counseling',
    website: '',
    is_verified: false,
    data_label: 'Demonstration Sample Data',
  });
  const [deptForm, setDeptForm] = useState({
    college_id: '',
    name: '',
    degree_type: 'B.Tech',
    duration_years: 4,
    courses_csv: '',
  });
  const [feeForm, setFeeForm] = useState({
    college_id: '',
    program_name: '',
    tuition_fee_annual: 120000,
    hostel_fee_annual: 60000,
  });
  const toast = useToast();

  const loadColleges = async () => {
    try {
      const res = await api.get('/colleges');
      const items = res.data.items || [];
      setColleges(items);
      if (items.length > 0 && !deptForm.college_id) {
        setDeptForm((p) => ({ ...p, college_id: items[0].id }));
        setFeeForm((p) => ({ ...p, college_id: items[0].id }));
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    loadColleges();
  }, []);

  const createCollege = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/colleges', collegeForm);
      setCollegeForm({ ...collegeForm, name: '', city: '', state: '', overview: '', website: '' });
      await loadColleges();
      toast.success('College created.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const createDepartment = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/departments', {
        college_id: deptForm.college_id,
        name: deptForm.name,
        degree_type: deptForm.degree_type,
        duration_years: Number(deptForm.duration_years),
        courses_offered: deptForm.courses_csv.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setDeptForm((p) => ({ ...p, name: '', courses_csv: '' }));
      await loadColleges();
      toast.success('Department added.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const createFee = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/fees', {
        college_id: feeForm.college_id,
        program_name: feeForm.program_name,
        tuition_fee_annual: Number(feeForm.tuition_fee_annual),
        hostel_fee_annual: Number(feeForm.hostel_fee_annual),
      });
      setFeeForm((p) => ({ ...p, program_name: '' }));
      await loadColleges();
      toast.success('Fee structure added.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/${deleteTarget.type}/${deleteTarget.id}`);
      await loadColleges();
      setDeleteTarget(null);
      toast.info('Record deleted.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="College, Department & Fee Management" subtitle="Add, review, or remove institution records">
      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title="Add College" />
          <form onSubmit={createCollege} className="space-y-3 text-xs">
            <input className="input-field" required placeholder="College Name" value={collegeForm.name} onChange={(e) => setCollegeForm((p) => ({ ...p, name: e.target.value }))} />
            <div className="grid grid-cols-2 gap-2">
              <input className="input-field" required placeholder="City" value={collegeForm.city} onChange={(e) => setCollegeForm((p) => ({ ...p, city: e.target.value }))} />
              <input className="input-field" required placeholder="State" value={collegeForm.state} onChange={(e) => setCollegeForm((p) => ({ ...p, state: e.target.value }))} />
            </div>
            <textarea rows={2} className="input-field" required placeholder="Overview" value={collegeForm.overview} onChange={(e) => setCollegeForm((p) => ({ ...p, overview: e.target.value }))} />
            <input className="input-field" placeholder="Data Label" value={collegeForm.data_label} onChange={(e) => setCollegeForm((p) => ({ ...p, data_label: e.target.value }))} />
            <Button type="submit" size="sm" className="w-full"><Plus className="h-4 w-4" /> Create College</Button>
          </form>
        </Card>

        <Card>
          <CardHeader title="Add Department" />
          <form onSubmit={createDepartment} className="space-y-3 text-xs">
            <select className="input-field" value={deptForm.college_id} onChange={(e) => setDeptForm((p) => ({ ...p, college_id: e.target.value }))}>
              {colleges.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input className="input-field" required placeholder="Department Name" value={deptForm.name} onChange={(e) => setDeptForm((p) => ({ ...p, name: e.target.value }))} />
            <div className="grid grid-cols-2 gap-2">
              <input className="input-field" required placeholder="Degree (B.Tech)" value={deptForm.degree_type} onChange={(e) => setDeptForm((p) => ({ ...p, degree_type: e.target.value }))} />
              <input type="number" className="input-field" placeholder="Years" value={deptForm.duration_years} onChange={(e) => setDeptForm((p) => ({ ...p, duration_years: e.target.value }))} />
            </div>
            <input className="input-field" placeholder="Courses (comma-separated)" value={deptForm.courses_csv} onChange={(e) => setDeptForm((p) => ({ ...p, courses_csv: e.target.value }))} />
            <Button type="submit" size="sm" className="w-full"><Plus className="h-4 w-4" /> Add Department</Button>
          </form>
        </Card>

        <Card>
          <CardHeader title="Add Fee Record" />
          <form onSubmit={createFee} className="space-y-3 text-xs">
            <select className="input-field" value={feeForm.college_id} onChange={(e) => setFeeForm((p) => ({ ...p, college_id: e.target.value }))}>
              {colleges.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input className="input-field" required placeholder="Program Name" value={feeForm.program_name} onChange={(e) => setFeeForm((p) => ({ ...p, program_name: e.target.value }))} />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" className="input-field" required placeholder="Tuition/yr" value={feeForm.tuition_fee_annual} onChange={(e) => setFeeForm((p) => ({ ...p, tuition_fee_annual: e.target.value }))} />
              <input type="number" className="input-field" placeholder="Hostel/yr" value={feeForm.hostel_fee_annual} onChange={(e) => setFeeForm((p) => ({ ...p, hostel_fee_annual: e.target.value }))} />
            </div>
            <Button type="submit" size="sm" className="w-full"><Plus className="h-4 w-4" /> Add Fee Record</Button>
          </form>
        </Card>
      </div>

      <div className="space-y-4">
        {colleges.map((col) => (
          <Card key={col.id} padding="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-heading text-base font-bold text-[#25213A]">{col.name}</h3>
                  <Badge variant={col.is_verified ? 'success' : 'warning'}>{col.data_label}</Badge>
                </div>
                <p className="text-xs text-[#77738A]">{col.city}, {col.state} &middot; {col.departments.length} depts &middot; {col.fees.length} fee records</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setDeleteTarget({ type: 'colleges', id: col.id, label: col.name })}>
                <Trash2 className="h-4 w-4 text-[#DC2626]" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete College Record"
        message={`Delete "${deleteTarget?.label}" and all linked departments/fees?`}
        confirmLabel="Delete"
      />
    </DashboardLayout>
  );
}
