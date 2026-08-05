import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, inputClass } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { GraduationCap, Plus, X, Info } from 'lucide-react';

export default function FacilityOrientation() {
  const { toast } = useToast();
  const { facility } = useFacility();
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ title: '', role_required: 'CNA', due_within_days: 7, description: '' });

  const load = async () => {
    if (!facility) return;
    try {
      const [c, e] = await Promise.all([
        api.entities.TrainingCourse.filter({ facility_id: facility.id }).catch(() => []),
        api.entities.TrainingEnrollment.filter({ facility_id: facility.id }).catch(() => []),
      ]);
      setCourses(c || []);
      setEnrollments(e || []);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [facility]);

  const add = async () => {
    if (!form.title) { toast({ title: 'Title required', variant: 'destructive' }); return; }
    try {
      await api.entities.TrainingCourse.create({ facility_id: facility.id, organization_id: facility.id, title: form.title, role_required: form.role_required, due_within_days: Number(form.due_within_days), description: form.description, has_quiz: false, certificate_required: true, active: true });
      setForm({ title: '', role_required: 'CNA', due_within_days: 7, description: '' });
      setAdding(false);
      toast({ title: 'Orientation added' });
      await load();
    } catch (e) {
      toast({ title: 'Could not add', description: e.message, variant: 'destructive' });
    }
  };

  const remove = async (c) => { await api.entities.TrainingCourse.delete(c.id); setCourses((p) => p.filter((x) => x.id !== c.id)); };

  if (loading) return <Page><LoadingState label="Loading orientation…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Facility Orientation" subtitle="Required orientation and training for caregivers assigned to your facility."
        actions={<button onClick={() => setAdding(true)} className="px-3.5 py-2 bg-[#2E1A47] text-white rounded-lg font-semibold text-sm flex items-center gap-1.5"><Plus className="w-4 h-4" /> Add course</button>} />
      <div className="mb-4 p-3 rounded-xl bg-[#F7F5FB] text-xs text-[#667085] flex items-start gap-2">
        <Info className="w-4 h-4 mt-0.5 shrink-0" />
        ZEYPOINT orientation is for facility onboarding only and is not represented as state-approved or accredited unless an administrator documents approval.
      </div>
      {adding && (
        <Card title="New Orientation Course" className="mb-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <input placeholder="Course title" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className={inputClass} />
            <select value={form.role_required} onChange={(e) => setForm((f) => ({ ...f, role_required: e.target.value }))} className={inputClass}>
              {['PCA', 'CNA', 'CMA', 'LPN', 'LVN', 'RN', 'Caregiver'].map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <input type="number" placeholder="Due within (days)" value={form.due_within_days} onChange={(e) => setForm((f) => ({ ...f, due_within_days: e.target.value }))} className={inputClass} />
            <input placeholder="Description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className={inputClass} />
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={add} className="px-4 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-semibold">Add</button>
            <button onClick={() => setAdding(false)} className="px-4 py-2 rounded-lg bg-white border border-[#E6E8EF] text-[#667085] text-sm font-semibold">Cancel</button>
          </div>
        </Card>
      )}
      {courses.length === 0 ? (
        <EmptyState icon={GraduationCap} title="No orientation courses" message="Create facility-specific orientation and training. Completion status tracks once caregivers are enrolled." />
      ) : (
        <div className="space-y-2">
          {courses.map((c) => {
            const done = enrollments.filter((e) => e.course_id === c.id && e.status === 'completed').length;
            const total = enrollments.filter((e) => e.course_id === c.id).length;
            return (
              <Card key={c.id}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-[#172033]">{c.title}</p>
                    <p className="text-xs text-[#667085]">{c.role_required} · Due within {c.due_within_days} days</p>
                    <p className="text-xs text-[#667085] mt-1">Completion: {done}/{total}</p>
                  </div>
                  <button onClick={() => remove(c)} className="px-3 py-1.5 rounded-lg bg-red-50 text-[#D93045] text-xs font-semibold flex items-center gap-1"><X className="w-3.5 h-3.5" /></button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </Page>
  );
}