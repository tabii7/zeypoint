import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, StatusBadge } from '@/components/zeypoint/FacilityShell';
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';

export default function StaffingCalendar() {
  const { facility } = useFacility();
  const [shifts, setShifts] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cursor, setCursor] = useState(new Date());

  useEffect(() => {
    if (!facility) return;
    (async () => {
      try {
        const [s, a] = await Promise.all([
          api.entities.Shift.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.ShiftAssignment.filter({ facility_id: facility.id }).catch(() => []),
        ]);
        setShifts((s || []).filter(notFictional));
        setAssignments((a || []).filter(notFictional));
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const startDay = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(startDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  const fmt = (d) => `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  if (loading) return <Page><LoadingState label="Loading calendar…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Staffing Calendar" subtitle="Your shifts and assignments by month."
        actions={<Link to="/facility/post" className="px-3.5 py-2 bg-[#0288D1] text-white rounded-lg font-semibold text-sm flex items-center gap-1.5"><CalendarPlus className="w-4 h-4" /> Post</Link>} />
      <div className="flex items-center justify-between mb-4">
        <button onClick={() => setCursor(new Date(year, month - 1, 1))} className="p-2 rounded-lg bg-white border border-[#E6E8EF]"><ChevronLeft className="w-4 h-4" /></button>
        <p className="font-bold text-[#172033]">{cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
        <button onClick={() => setCursor(new Date(year, month + 1, 1))} className="p-2 rounded-lg bg-white border border-[#E6E8EF]"><ChevronRight className="w-4 h-4" /></button>
      </div>
      <Card>
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <p key={i} className="text-[10px] font-bold text-[#667085] text-center">{d}</p>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (!d) return <div key={i} />;
            const date = fmt(d);
            const dayShifts = shifts.filter((s) => s.date === date);
            return (
              <div key={i} className="min-h-[64px] p-1.5 rounded-lg bg-[#F7F5FB]">
                <p className="text-[10px] font-semibold text-[#667085]">{d}</p>
                {dayShifts.slice(0, 3).map((s) => (
                  <div key={s.id} className="mt-1 text-[9px] font-semibold px-1 py-0.5 rounded bg-[#2E1A47] text-white truncate">{s.position} {s.start_time}</div>
                ))}
                {dayShifts.length > 3 && <p className="text-[9px] text-[#667085]">+{dayShifts.length - 3}</p>}
              </div>
            );
          })}
        </div>
      </Card>
      {shifts.length === 0 && <div className="mt-4"><EmptyState icon={CalendarDays} title="No shifts scheduled" message="Posted shifts will appear on the calendar automatically." /></div>}
    </Page>
  );
}