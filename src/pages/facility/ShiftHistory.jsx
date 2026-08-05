import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, StatusBadge } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { History, Download } from 'lucide-react';

export default function ShiftHistory() {
  const { toast } = useToast();
  const { facility } = useFacility();
  const [shifts, setShifts] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!facility) return;
    (async () => {
      try {
        const [s, a] = await Promise.all([
          api.entities.Shift.filter({ facility_id: facility.id }, '-date').catch(() => []),
          api.entities.ShiftAssignment.filter({ facility_id: facility.id }).catch(() => []),
        ]);
        setShifts((s || []).filter(notFictional));
        setAssignments((a || []).filter(notFictional));
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  const done = (x) => ['completed', 'cancelled_by_facility', 'cancelled_by_caregiver', 'no_show', 'timesheet_approved', 'paid', 'administratively_closed'].includes(x.status || x.assignment_status);
  const history = [
    ...shifts.filter(done).map((s) => ({ kind: 'shift', id: s.id, label: s.position, date: s.date, status: s.status, detail: `${s.filled || 0}/${s.openings || 1} filled · $${s.hourly_rate}/hr` })),
    ...assignments.filter(done).map((a) => ({ kind: 'assignment', id: a.id, label: `${a.caregiver_name} · ${a.position}`, date: a.shift_date, status: a.assignment_status, detail: a.facility_name })),
  ].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const filtered = history.filter((h) => filter === 'all' || h.status === filter);

  const exportCsv = () => {
    const rows = [['Date', 'Item', 'Status', 'Details'], ...filtered.map((h) => [h.date || '', h.label, h.status, h.detail])];
    const csv = rows.map((r) => r.map((c) => `"${(c || '').toString().replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'shift-history.csv'; a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'CSV exported' });
  };

  if (loading) return <Page><LoadingState label="Loading history…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Shift History" subtitle="Completed, cancelled and no-show records." actions={<button onClick={exportCsv} className="px-3 py-2 bg-white border border-[#E6E8EF] rounded-lg text-sm font-semibold text-[#667085] flex items-center gap-1"><Download className="w-4 h-4" /> Export CSV</button>} />
      <div className="flex gap-2 mb-5 overflow-x-auto zey-no-scrollbar pb-1">
        {[{ k: 'all', l: 'All' }, { k: 'completed', l: 'Completed' }, { k: 'no_show', l: 'No-show' }, { k: 'cancelled_by_facility', l: 'Cancelled (facility)' }, { k: 'cancelled_by_caregiver', l: 'Cancelled (caregiver)' }].map((t) => (
          <button key={t.k} onClick={() => setFilter(t.k)} className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap ${filter === t.k ? 'bg-[#2E1A47] text-white' : 'bg-white text-[#667085] border border-[#E6E8EF]'}`}>{t.l}</button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <EmptyState icon={History} title="No history yet" message="Completed, cancelled and no-show shifts will be archived here." />
      ) : (
        <div className="space-y-2">
          {filtered.map((h) => (
            <div key={h.kind + h.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-[#E6E8EF]">
              <div><p className="font-semibold text-sm text-[#172033]">{h.label}</p><p className="text-xs text-[#667085]">{h.date || '—'} · {h.detail}</p></div>
              <StatusBadge status={h.status} />
            </div>
          ))}
        </div>
      )}
    </Page>
  );
}