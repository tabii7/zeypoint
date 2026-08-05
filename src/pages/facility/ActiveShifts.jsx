import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, StatusBadge } from '@/components/zeypoint/FacilityShell';
import { Activity, Clock } from 'lucide-react';

export default function ActiveShifts() {
  const { facility } = useFacility();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!facility) return;
    (async () => {
      try {
        const asg = await api.entities.ShiftAssignment.filter({ facility_id: facility.id }, '-shift_date');
        setAssignments((asg || []).filter((a) => ['on_the_way', 'checked_in', 'in_progress', 'checked_out', 'at_risk'].includes(a.assignment_status) && notFictional(a)));
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  if (loading) return <Page><LoadingState label="Loading active shifts…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Active Shifts" subtitle="Live view of shifts in progress today." />
      {assignments.length === 0 ? (
        <EmptyState icon={Activity} title="No active shifts" message="Confirmed, on-the-way, checked-in and in-progress assignments appear here in real time."
          action={<a href="/facility/attendance" className="px-4 py-2 bg-[#2E1A47] text-white rounded-lg text-sm font-semibold">Open Live Attendance</a>} />
      ) : (
        <div className="space-y-3">
          {assignments.map((a) => (
            <Card key={a.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-[#172033]">{a.caregiver_name} <span className="text-sm font-normal text-[#667085]">· {a.position}</span></p>
                  <p className="text-xs text-[#667085] mt-1 flex items-center gap-1"><Clock className="w-3 h-3" /> {a.shift_date} {a.start_time}–{a.end_time}</p>
                  {a.assignment_status === 'at_risk' && <p className="text-xs text-[#D93045] font-semibold mt-1">At risk — consider requesting a replacement.</p>}
                </div>
                <StatusBadge status={a.assignment_status} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}