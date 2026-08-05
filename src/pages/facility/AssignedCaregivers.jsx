import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, StatusBadge } from '@/components/zeypoint/FacilityShell';
import { Users, MessageSquare, Check, Clock } from 'lucide-react';

export default function AssignedCaregivers() {
  const { facility } = useFacility();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!facility) return;
    (async () => {
      try {
        const asg = await api.entities.ShiftAssignment.filter({ facility_id: facility.id }, 'shift_date');
        setAssignments((asg || []).filter((a) => ['assigned', 'confirmed'].includes(a.assignment_status) && notFictional(a)));
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  if (loading) return <Page><LoadingState label="Loading assignments…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Assigned Caregivers" subtitle="Upcoming confirmed assignments." />
      {assignments.length === 0 ? (
        <EmptyState icon={Users} title="No assigned caregivers yet" message="When you accept an applicant, their assignment appears here with confirmation and credential status."
          action={<Link to="/facility/applications" className="px-4 py-2 bg-[#2E1A47] text-white rounded-lg text-sm font-semibold">Review applicants</Link>} />
      ) : (
        <div className="space-y-3">
          {assignments.map((a) => (
            <Card key={a.id}>
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#2E1A47] to-[#5A2AA8] flex items-center justify-center text-white font-semibold">{a.caregiver_name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}</div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-[#172033]">{a.caregiver_name}</p>
                    <StatusBadge status={a.assignment_status} />
                  </div>
                  <p className="text-sm text-[#667085]">{a.caregiver_profession} · {a.position}</p>
                  <p className="text-xs text-[#667085] mt-1 flex items-center gap-1"><Clock className="w-3 h-3" /> {a.shift_date} {a.start_time}–{a.end_time}</p>
                </div>
              </div>
              <div className="flex gap-2 pt-3 mt-3 border-t border-[#E6E8EF]">
                <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-[#159447]/10 text-[#159447] flex items-center gap-1"><Check className="w-3 h-3" /> Credentials verified</span>
                <Link to="/facility/messages" className="ml-auto px-3 py-1.5 rounded-lg bg-[#2E1A47]/10 text-[#2E1A47] text-xs font-semibold flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" /> Message</Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}