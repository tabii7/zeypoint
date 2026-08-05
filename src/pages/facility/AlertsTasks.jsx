import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState } from '@/components/zeypoint/FacilityShell';
import { BellRing, ClipboardCheck, Zap, Receipt, UserCheck, AlertOctagon } from 'lucide-react';

export default function AlertsTasks() {
  const { facility } = useFacility();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!facility) return;
    (async () => {
      try {
        const [apps, ts, reps, inv, asg] = await Promise.all([
          api.entities.ShiftApplication.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.Timesheet.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.ReplacementRequest.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.FacilityInvoice.filter({ organization_id: facility.id }).catch(() => []),
          api.entities.ShiftAssignment.filter({ facility_id: facility.id }).catch(() => []),
        ]);
        const list = [];
        (apps || []).filter(notFictional).filter((a) => a.application_status === 'applied').forEach((a) => list.push({ id: 'app-' + a.id, label: `Application from ${a.caregiver_name}`, to: '/facility/applications', icon: UserCheck }));
        (ts || []).filter(notFictional).filter((t) => ['completed', 'submitted'].includes(t.status)).forEach((t) => list.push({ id: 'ts-' + t.id, label: `Timesheet to review: ${t.caregiver_name}`, to: '/facility/timesheets', icon: ClipboardCheck }));
        (ts || []).filter(notFictional).filter((t) => t.status === 'disputed').forEach((t) => list.push({ id: 'dsp-' + t.id, label: `Disputed timesheet: ${t.caregiver_name}`, to: '/facility/timesheets', icon: AlertOctagon }));
        (reps || []).filter(notFictional).filter((r) => r.status === 'open').forEach((r) => list.push({ id: 'rep-' + r.id, label: `Replacement needed: ${r.position}`, to: '/facility/replacement', icon: Zap }));
        (inv || []).filter(notFictional).filter((i) => ['issued', 'past_due'].includes(i.status)).forEach((i) => list.push({ id: 'inv-' + i.id, label: `Invoice ${i.period_start}→${i.period_end}`, to: '/facility/invoices', icon: Receipt }));
        (asg || []).filter(notFictional).filter((a) => a.assignment_status === 'at_risk').forEach((a) => list.push({ id: 'atrisk-' + a.id, label: `At-risk assignment: ${a.caregiver_name}`, to: '/facility/active', icon: AlertOctagon }));
        setTasks(list);
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  if (loading) return <Page><LoadingState label="Loading alerts…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Alerts & Tasks" subtitle="Everything needing your attention in one place." />
      {tasks.length === 0 ? (
        <EmptyState icon={BellRing} title="All clear" message="No urgent alerts or pending tasks right now. You're up to date." />
      ) : (
        <div className="space-y-2">
          {tasks.map((t) => (
            <Link key={t.id} to={t.to} className="flex items-center gap-3 p-3 rounded-xl bg-white border border-[#E6E8EF] hover:border-[#2E1A47]/30">
              <t.icon className="w-5 h-5 text-[#0288D1]" />
              <span className="text-sm font-semibold text-[#172033] flex-1">{t.label}</span>
              <span className="text-xs text-[#667085]">Open</span>
            </Link>
          ))}
        </div>
      )}
    </Page>
  );
}