import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitCompare, Info } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader } from '../../components/ui';

export function WhatIfSimulatorPage() {
  const [careers, setCareers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [simResult, setSimResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api
      .get('/careers')
      .then((res) => {
        const items = res.data.items || [];
        setCareers(items);
        if (items.length >= 2) {
          setSelectedIds([items[0].id, items[1].id]);
        }
      })
      .catch(() => {});
  }, []);

  const toggleCareer = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) {
        toast.warning('Select 2 or 3 careers to simulate.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const runSimulation = async () => {
    if (selectedIds.length < 2) {
      toast.warning('Select at least 2 careers.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/careers/simulate', { career_ids: selectedIds });
      setSimResult(res.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const setAsTargetCareer = async (careerId, title) => {
    try {
      await api.put('/students/profile', { target_career_id: careerId });
      toast.success(`Target career switched to ${title}. Roadmap & Readiness updated!`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="What-If Career Simulator"
      subtitle="Compare 2-3 career options to explore skill gaps and how your roadmap changes"
    >
      <Card className="mb-6" padding="p-5">
        <CardHeader
          title="Select 2 or 3 Careers to Simulate"
          action={
            <Button onClick={runSimulation} loading={loading} size="sm">
              <GitCompare className="h-4 w-4" /> Run Simulation
            </Button>
          }
        />
        <div className="flex flex-wrap gap-2">
          {careers.map((c) => {
            const active = selectedIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleCareer(c.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[#7027C8] bg-[#7027C8] text-white'
                    : 'border-[#E6D6FF] bg-[#F8F7FC] text-[#452078] hover:bg-[#E6D6FF]/50'
                }`}
              >
                {c.title}
              </button>
            );
          })}
        </div>
      </Card>

      {simResult && (
        <div className="space-y-6">
          <div className="flex items-start gap-3 rounded-2xl border border-[#E6D6FF] bg-white p-4 text-xs text-[#77738A]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7027C8]" />
            <p>{simResult.assumption_notice}</p>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {simResult.simulations.map((sim) => (
              <Card key={sim.career_id} padding="p-5" className="flex flex-col justify-between">
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <Badge>{sim.category}</Badge>
                    <Badge variant="purple">{sim.skill_coverage_pct}% Skill Match</Badge>
                  </div>
                  <h3 className="font-heading text-lg font-bold text-[#25213A]">{sim.title}</h3>
                  <p className="text-[#77738A]">
                    <strong>Estimated Roadmap Effort:</strong> {sim.estimated_roadmap_hours} hours
                  </p>
                  <div>
                    <p className="font-semibold text-[#16A34A]">Already Covered:</p>
                    <p className="text-[#77738A]">
                      {sim.matched_skills.length ? sim.matched_skills.join(', ') : 'None yet'}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#F59E0B]">Missing Skills:</p>
                    <p className="text-[#77738A]">
                      {sim.missing_skills.length ? sim.missing_skills.join(', ') : 'All covered!'}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#452078]">Roadmap Path Preview:</p>
                    <ul className="mt-1 space-y-1 text-[#77738A]">
                      {sim.roadmap_milestones.map((m) => (
                        <li key={m.title}>
                          <strong className="text-[#25213A]">{m.level}:</strong> {m.title} ({m.hours}h)
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-5 flex gap-2 border-t border-[#F8F7FC] pt-4">
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => setAsTargetCareer(sim.career_id, sim.title)}
                  >
                    Switch Target
                  </Button>
                  <Link to={`/roadmaps?careerId=${sim.career_id}`}>
                    <Button variant="secondary" size="sm">
                      Roadmap
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
