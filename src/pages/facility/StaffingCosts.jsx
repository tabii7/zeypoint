import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState } from '@/components/zeypoint/FacilityShell';
import { DollarSign, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function StaffingCosts() {
  const { facility } = useFacility();
  const [shifts, setShifts] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!facility) return;
    (async () => {
      try {
        const [s, pay] = await Promise.all([
          api.entities.Shift.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.CaregiverPayment.filter({}).catch(() => []),
        ]);
        setShifts((s || []).filter(notFictional));
        setPayments((pay || []).filter((p) => p.facility_name === (facility.display_name || facility.organization_name) && notFictional(p)));
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  const completed = shifts.filter((s) => ['completed', 'timesheet_approved', 'paid'].includes(s.status));
  const totalCost = completed.reduce((sum, s) => sum + ((s.duration_hours || 0) * (s.hourly_rate || 0) + (s.bonus || 0)) * (s.filled || 0), 0);
  const byRole = completed.reduce((acc, s) => { acc[s.position] = (acc[s.position] || 0) + ((s.duration_hours || 0) * (s.hourly_rate || 0) + (s.bonus || 0)) * (s.filled || 0); return acc; }, {});
  const chartData = Object.entries(byRole).map(([role, cost]) => ({ role, cost: Math.round(cost) }));

  if (loading) return <Page><LoadingState label="Loading costs…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Staffing Costs" subtitle="Cost by role, based on completed shifts and approved payments." />
      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="bg-white rounded-2xl border border-[#E6E8EF] p-4"><div className="w-10 h-10 rounded-xl bg-[#159447]/10 flex items-center justify-center mb-3"><DollarSign className="w-5 h-5 text-[#159447]" /></div><p className="text-2xl font-extrabold text-[#172033]">${totalCost.toFixed(0)}</p><p className="text-xs text-[#667085]">Completed shift cost</p></div>
        <div className="bg-white rounded-2xl border border-[#E6E8EF] p-4"><div className="w-10 h-10 rounded-xl bg-[#2E1A47]/10 flex items-center justify-center mb-3"><TrendingUp className="w-5 h-5 text-[#2E1A47]" /></div><p className="text-2xl font-extrabold text-[#172033]">${payments.reduce((s, p) => s + (p.gross_amount || 0), 0).toFixed(0)}</p><p className="text-xs text-[#667085]">Approved payments</p></div>
      </div>
      {chartData.length === 0 ? (
        <EmptyState icon={DollarSign} title="No cost data yet" message="Cost charts appear once shifts are completed and timecards approved." />
      ) : (
        <Card title="Cost by Role">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6E8EF" />
              <XAxis dataKey="role" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="cost" fill="#2E1A47" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}
    </Page>
  );
}