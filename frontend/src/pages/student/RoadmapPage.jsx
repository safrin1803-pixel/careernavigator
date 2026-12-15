import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Circle, Clock, Info, Map, Sparkles } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader, CardSkeleton, EmptyState } from '../../components/ui';

const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Job Ready'];

export function RoadmapPage() {
  const [searchParams] = useSearchParams();
  const initialCareerId = searchParams.get('careerId') || '';
  const [careers, setCareers] = useState([]);
  const [selectedCareerId, setSelectedCareerId] = useState(initialCareerId);
  const [roadmaps, setRoadmaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const toast = useToast();

  const loadRoadmaps = async (cId) => {
    setLoading(true);
    try {
      const params = cId ? { career_id: cId } : {};
      const res = await api.get('/roadmaps', { params });
      setRoadmaps(res.data.items || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api
      .get('/careers')
      .then((res) => {
        const items = res.data.items || [];
        setCareers(items);
        if (!selectedCareerId && items.length > 0) {
          setSelectedCareerId(items[0].id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedCareerId) {
      loadRoadmaps(selectedCareerId);
    } else {
      loadRoadmaps('');
    }
  }, [selectedCareerId]);

  const activeRoadmap =
    roadmaps.find((r) => !r.is_template && (!selectedCareerId || r.career_id === selectedCareerId)) ||
    roadmaps[0];

  const handlePersonalize = async () => {
    if (!selectedCareerId) return;
    setCreating(true);
    try {
      await api.post('/roadmaps', { career_id: selectedCareerId });
      await loadRoadmaps(selectedCareerId);
      toast.success('Personalized learning roadmap activated!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const toggleTask = async (task) => {
    try {
      const res = await api.patch(`/roadmaps/tasks/${task.id}/complete`, {
        is_completed: !task.is_completed,
      });
      setRoadmaps((prev) => prev.map((rm) => (rm.id === res.data.id ? res.data : rm)));
      toast.success(
        !task.is_completed ? `Completed: ${task.title}` : `Reopened: ${task.title}`
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Personalized Career Roadmaps"
      subtitle="Structured Beginner-to-Job-Ready learning milestones with PostgreSQL progress tracking"
    >
      <Card className="mb-6" padding="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-semibold text-[#25213A]">Select Career Path:</label>
            <select
              className="input-field max-w-xs"
              value={selectedCareerId}
              onChange={(e) => setSelectedCareerId(e.target.value)}
            >
              {careers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          {activeRoadmap?.is_template && (
            <Button onClick={handlePersonalize} loading={creating} size="sm">
              <Sparkles className="h-4 w-4" /> Save Personal Roadmap
            </Button>
          )}
        </div>
      </Card>

      {loading ? (
        <CardSkeleton />
      ) : !activeRoadmap ? (
        <EmptyState
          icon={Map}
          title="No roadmap available"
          description="Select a career path above to generate your learning roadmap."
        />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader
              title={activeRoadmap.title}
              subtitle={activeRoadmap.description}
              action={
                <Badge variant="purple">
                  {activeRoadmap.completed_tasks}/{activeRoadmap.total_tasks} Milestones (
                  {activeRoadmap.progress_pct}%)
                </Badge>
              }
            />
            <div className="h-3 w-full overflow-hidden rounded-full bg-[#E6D6FF]">
              <div
                className="h-full rounded-full bg-[#7027C8] transition-all"
                style={{ width: `${activeRoadmap.progress_pct}%` }}
              />
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-3 text-xs">
              <div className="rounded-xl bg-[#F8F7FC] p-3.5">
                <p className="font-semibold text-[#16A34A]">Completed Skills</p>
                <p className="mt-1 text-[#77738A]">
                  {activeRoadmap.completed_skills.length > 0
                    ? activeRoadmap.completed_skills.join(', ')
                    : 'Complete tasks below to unlock skill milestones.'}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8F7FC] p-3.5">
                <p className="font-semibold text-[#452078]">Pending Skills</p>
                <p className="mt-1 text-[#77738A]">
                  {activeRoadmap.pending_skills.length > 0
                    ? activeRoadmap.pending_skills.join(', ')
                    : 'All roadmap skills covered!'}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8F7FC] p-3.5">
                <p className="font-semibold text-[#F59E0B]">Skill-Gap Suggestions</p>
                <p className="mt-1 text-[#77738A]">
                  {activeRoadmap.skill_gap_suggestions.length > 0
                    ? `Recommended focus: ${activeRoadmap.skill_gap_suggestions.join(', ')}`
                    : 'Your profile already includes the core skills for this role.'}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 text-xs text-[#77738A]">
              <Info className="h-4 w-4 shrink-0 text-[#7027C8]" />
              <span>{activeRoadmap.certification_notice}</span>
            </div>
          </Card>

          <div className="space-y-6">
            {LEVELS.map((level) => {
              const levelTasks = activeRoadmap.tasks.filter((t) => t.level === level);
              if (levelTasks.length === 0) return null;
              return (
                <div key={level}>
                  <h3 className="mb-3 font-heading text-base font-bold text-[#452078]">{level}</h3>
                  <div className="space-y-3">
                    {levelTasks.map((task) => (
                      <Card key={task.id} padding="p-5">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => toggleTask(task)}
                              className="mt-0.5 text-[#7027C8] hover:opacity-80"
                              aria-label={`Toggle ${task.title}`}
                            >
                              {task.is_completed ? (
                                <CheckCircle2 className="h-6 w-6 text-[#16A34A]" />
                              ) : (
                                <Circle className="h-6 w-6 text-[#B58AE8]" />
                              )}
                            </button>
                            <div>
                              <h4
                                className={`font-heading text-base font-semibold ${
                                  task.is_completed
                                    ? 'text-[#77738A] line-through'
                                    : 'text-[#25213A]'
                                }`}
                              >
                                {task.title}
                              </h4>
                              <p className="mt-1 text-xs text-[#77738A]">{task.description}</p>
                              <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                                <div>
                                  <strong className="text-[#452078]">Topics: </strong>
                                  <span className="text-[#77738A]">
                                    {(task.topics || []).join(', ')}
                                  </span>
                                </div>
                                <div>
                                  <strong className="text-[#452078]">Suggested Project: </strong>
                                  <span className="text-[#77738A]">
                                    {(task.suggested_projects || []).join(', ')}
                                  </span>
                                </div>
                                <div>
                                  <strong className="text-[#452078]">Practice: </strong>
                                  <span className="text-[#77738A]">
                                    {(task.practice_activities || []).join('; ')}
                                  </span>
                                </div>
                                {task.certifications?.length > 0 && (
                                  <div>
                                    <strong className="text-[#452078]">Study Track: </strong>
                                    <span className="text-[#77738A]">
                                      {task.certifications.join(', ')}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <Badge variant="neutral">
                              <Clock className="h-3 w-3" /> {task.estimated_hours}h
                            </Badge>
                            <Button
                              variant={task.is_completed ? 'secondary' : 'primary'}
                              size="sm"
                              onClick={() => toggleTask(task)}
                            >
                              {task.is_completed ? 'Completed' : 'Mark Complete'}
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
