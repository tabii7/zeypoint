import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, inputClass } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { LayoutGrid, Plus, Info } from 'lucide-react';

export default function CoverageBoard() {
  const { toast } = useToast();
  const { facility, locations } = useFacility();
  const [shifts, setShifts] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('day');
  const [adding, setAdding] = useState(false);
  const [plan, setPlan] = useState({ role: 'CNA', required: 1 });

  useEffect(() => {
    if (!facility) return;
    (async () => {
      try {
        const [s, a, p] = await Promise.all([
          api.entities.Shift.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.ShiftAssignment.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.Shift.filter({ facility_id: facility.id }).catch(() => []),
        ]);
        setShifts((s || []).filter(notFictional));
        setAssignments((a || []).filter(notFictional));
        setPlans([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  const today = new Date().toISOString().slice(0, 10);
  const days = view === 'day' ? [today] : Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d.toISOString().slice(0, 10); });

  const byRole = shifts.filter((s) => days.includes(s.date)).reduce((acc, s) => { (acc[s.position] = acc[s.position] || { required: 0, assigned: 0 }); acc[s.position].required += s.openings || 0; return acc; }, {});
  assignments.filter((a) => days.includes(a.shift_date)).forEach((a) => { if (byRole[a.position]) byRole[a.position].assigned += 1; });

  if (loading) return <Page><LoadingState label="Loading coverage…" /></Page>;

  return (
    <Page max="max-w-5xl">
      <PageHeader title="Coverage Board" subtitle="Compare required headcount to confirmed assignments by role."
        actions={<button onClick={() => setAdding(true)} className="px-3.5 py-2 bg-[#2E1A47] text-white rounded-lg font-semibold text-sm flex items-center gap-1.5"><Plus className="w-4 h-4" /> Add demand</button>} />
      <div className="mb-4 p-3 rounded-xl bg-[#F7F5FB] text-xs text-[#667085] flex items-start gap-2">
        <Info className="w-4 h-4 mt-0.5 shrink-0" />
        Coverage figures are operational estimates, not clinical staffing advice.
      </div>
      <div className="flex gap-2 mb-5">
        {[{ k: 'day', l: 'Today' }, { k: 'week', l: '7-Day' }].map((v) => (
          <button key={v.k} onClick={() => setView(v.k)} className={`px-4 py-1.5 rounded-full text-sm font-semibold ${view === v.k ? 'bg-[#2E1A47] text-white' : 'bg-white text-[#667085] border border-[#E6E8EF]'}`}>{v.l}</button>
        ))}
      </div>
      {adding && (
        <Card title="Add Staffing Demand" className="mb-4">
          <div className="flex gap-3 flex-wrap items-end">
            <select value={plan.role} onChange={(e) => setPlan((p) => ({ ...p, role: e.target.value }))} className={inputClass}>
              {['PCA', 'CNA', 'LPN', 'LVN', 'RN'].map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <input type="number" min="1" value={plan.required} onChange={(e) => setPlan((p) => ({ ...p, required: e.target.value }))} className={`${inputClass} w-32`} placeholder="Required" />
            <button onClick={() => { setAdding(false); toast({ title: 'Demand noted', description: 'Demand planning records will persist once the demand-plan entity is enabled.' }); }} className="px-4 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-semibold">Save</button>
          </div>
        </Card>
      )}
      {Object.keys(byRole).length === 0 ? (
        <EmptyState icon={LayoutGrid} title="No coverage data" message="Post shifts to see required headcount versus assigned coverage by role." />
      ) : (
        <div className="space-y-2">
          {Object.entries(byRole).map(([role, c]) => {
            const gap = Math.max(0, c.required - c.assigned);
            return (
              <Card key={role}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-[#172033]">{role}</p>
                    <p className="text-xs text-[#667085]">Required: {c.required} · Assigned: {c.assigned}</p>
                  </div>
                  <span className={`text-sm font-bold px-3 py-1 rounded-full ${gap > 0 ? 'bg-red-100 text-[#D93045]' : 'bg-[#159447]/10 text-[#159447]'}`}>{gap > 0 ? `${gap} uncovered` : 'Covered'}</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </Page>
  );
}