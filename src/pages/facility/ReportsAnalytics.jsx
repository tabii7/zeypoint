import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { BarChart3, Download } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function ReportsAnalytics() {
  const { toast } = useToast();
  const { facility } = useFacility();
  const [shifts, setShifts] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!facility) return;
    (async () => {
      try {
        const [s, a, t] = await Promise.all([
          api.entities.Shift.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.ShiftAssignment.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.Timesheet.filter({ facility_id: facility.id }).catch(() => []),
        ]);
        setShifts((s || []).filter(notFictional));
        setAssignments((a || []).filter(notFictional));
        setTimesheets((t || []).filter(notFictional));
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  const totalOpenings = shifts.reduce((s, x) => s + (x.openings || 0), 0);
  const totalFilled = shifts.reduce((s, x) => s + (x.filled || 0), 0);
  const fillRate = totalOpenings ? Math.round((totalFilled / totalOpenings) * 100) : 0;
  const noShow = assignments.filter((a) => a.assignment_status === 'no_show').length;
  const cancelled = assignments.filter((a) => ['cancelled_by_caregiver', 'cancelled_by_facility'].includes(a.assignment_status)).length;
  const totalHours = timesheets.reduce((s, t) => s + (t.hours_worked || 0), 0);
  const disputed = timesheets.filter((t) => t.status === 'disputed').length;

  const metrics = [
    { label: 'Fill rate', value: `${fillRate}%` },
    { label: 'Total shifts', value: shifts.length },
    { label: 'Total hours', value: totalHours.toFixed(0) },
    { label: 'No-shows', value: noShow },
    { label: 'Cancellations', value: cancelled },
    { label: 'Disputed timecards', value: disputed },
  ];
  const chartData = shifts.reduce((acc, s) => { acc[s.position] = (acc[s.position] || 0) + 1; return acc; }, {});
  const bars = Object.entries(chartData).map(([role, count]) => ({ role, count }));

  const exportCsv = () => {
    const rows = [['Metric', 'Value'], ...metrics.map((m) => [m.label, m.value])];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'facility-report.csv'; a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Report exported' });
  };

  if (loading) return <Page><LoadingState label="Loading reports…" /></Page>;

  return (
    <Page max="max-w-5xl">
      <PageHeader title="Reports & Analytics" subtitle="Operational metrics from your real data. Test records are excluded."
        actions={<button onClick={exportCsv} className="px-3 py-2 bg-white border border-[#E6E8EF] rounded-lg text-sm font-semibold text-[#667085] flex items-center gap-1"><Download className="w-4 h-4" /> Export CSV</button>} />
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
        {metrics.map((m) => (
          <div key={m.label} className="bg-white rounded-2xl border border-[#E6E8EF] p-4"><p className="text-2xl font-extrabold text-[#172033]">{m.value}</p><p className="text-xs text-[#667085]">{m.label}</p></div>
        ))}
      </div>
      {bars.length === 0 ? (
        <EmptyState icon={BarChart3} title="No data to report yet" message="Once you post and fill shifts, charts and metrics populate here." />
      ) : (
        <Card title="Shifts by Role">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={bars}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6E8EF" />
              <XAxis dataKey="role" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#0288D1" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}
    </Page>
  );
}