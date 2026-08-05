import React, { useState, useEffect, useMemo } from 'react';
import { api } from '@/api/apiClient';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import { Loader2, Users, Building2, CalendarClock, Wallet, Star, TrendingUp, FileCheck2 } from 'lucide-react';
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts';

const CHART = {
  purple: '#2E1A47', orange: '#0288D1', green: '#159447', amber: '#29B6F6', red: '#D93045', blue: '#6366f1',
};
const PIE_COLORS = [CHART.purple, CHART.orange, CHART.green, CHART.amber, CHART.red, CHART.blue, '#94a3b8'];

function fmtMoney(n) { return '$' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 }); }

export default function AdminReports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [shifts, caregivers, facilities, applications, timesheets, reviews] = await Promise.all([
          api.entities.Shift.list('-created_date', 500),
          api.entities.CaregiverProfile.list('-created_date', 500),
          api.entities.Facility.list('-created_date', 500),
          api.entities.ShiftApplication.list('-created_date', 500),
          api.entities.Timesheet.list('-created_date', 500),
          api.entities.Review.list('-created_date', 500),
        ]);
        setData({ shifts, caregivers, facilities, applications, timesheets, reviews });
      } catch {
        setData({ shifts: [], caregivers: [], facilities: [], applications: [], timesheets: [], reviews: [] });
      } finally { setLoading(false); }
    })();
  }, []);

  const kpis = useMemo(() => {
    if (!data) return null;
    const earnings = data.timesheets.reduce((s, t) => s + (t.gross_pay || 0), 0);
    const verifiedCaregivers = data.caregivers.filter(c => c.verification_status === 'verified').length;
    const activeFacilities = data.facilities.filter(f => f.status === 'active').length;
    const filledShifts = data.shifts.filter(s => ['filled', 'completed', 'in_progress'].includes(s.status)).length;
    const avgRating = data.reviews.length ? (data.reviews.reduce((s, r) => s + (r.rating || 0), 0) / data.reviews.length) : 0;
    return {
      totalShifts: data.shifts.length,
      totalCaregivers: data.caregivers.length,
      verifiedCaregivers,
      totalFacilities: data.facilities.length,
      activeFacilities,
      totalApplications: data.applications.length,
      filledShifts,
      earnings,
      avgRating: avgRating.toFixed(1),
      totalReviews: data.reviews.length,
    };
  }, [data]);

  const shiftStatusData = useMemo(() => {
    if (!data) return [];
    const map = {};
    data.shifts.forEach(s => { map[s.status] = (map[s.status] || 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [data]);

  const appStatusData = useMemo(() => {
    if (!data) return [];
    const map = {};
    data.applications.forEach(a => { map[a.application_status] = (map[a.application_status] || 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [data]);

  const shiftsByState = useMemo(() => {
    if (!data) return [];
    const map = {};
    data.shifts.forEach(s => { if (s.state) map[s.state] = (map[s.state] || 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8);
  }, [data]);

  const ratingDist = useMemo(() => {
    if (!data) return [];
    const map = { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 };
    data.reviews.forEach(r => { const k = String(Math.round(r.rating || 0)); if (map[k] !== undefined) map[k]++; });
    return Object.entries(map).map(([name, value]) => ({ name: name + '★', value })).reverse();
  }, [data]);

  if (loading || !kpis) {
    return (
      <div>
        <AdminPageHeader title="Reports & Analytics" subtitle="Platform-wide insights" />
        <div className="p-6 text-center py-10 text-gray-400"><Loader2 className="w-5 h-5 animate-spin inline" /></div>
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader title="Reports & Analytics" subtitle="Platform-wide insights from live data" />

      <div className="p-6 space-y-6">
        {/* KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Kpi icon={<CalendarClock className="w-5 h-5" />} label="Total Shifts" value={kpis.totalShifts} sub={`${kpis.filledShifts} filled`} color="bg-purple-50 text-[#2E1A47]" />
          <Kpi icon={<Users className="w-5 h-5" />} label="Caregivers" value={kpis.totalCaregivers} sub={`${kpis.verifiedCaregivers} verified`} color="bg-blue-50 text-[#6366f1]" />
          <Kpi icon={<Building2 className="w-5 h-5" />} label="Facilities" value={kpis.totalFacilities} sub={`${kpis.activeFacilities} active`} color="bg-blue-50 text-[#0288D1]" />
          <Kpi icon={<Wallet className="w-5 h-5" />} label="Gross Earnings" value={fmtMoney(kpis.earnings)} sub={`${kpis.totalApplications} applications`} color="bg-green-50 text-[#159447]" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Shifts by status */}
          <ChartCard title="Shifts by Status">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={shiftStatusData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f1f1" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-15} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #eee', fontSize: 12 }} />
                <Bar dataKey="value" fill={CHART.purple} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Applications by status */}
          <ChartCard title="Applications by Status">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={appStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} innerRadius={45} paddingAngle={2}>
                  {appStatusData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #eee', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Shifts by state */}
          <ChartCard title="Top States by Shift Volume">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={shiftsByState} layout="vertical" margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f1f1" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={50} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #eee', fontSize: 12 }} />
                <Bar dataKey="value" fill={CHART.orange} radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Rating distribution */}
          <ChartCard title={`Rating Distribution · ${kpis.avgRating} avg`}>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={ratingDist} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f1f1" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #eee', fontSize: 12 }} />
                <Bar dataKey="value" fill={CHART.amber} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* Secondary stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MiniStat icon={<FileCheck2 className="w-4 h-4 text-[#2E1A47]" />} label="Applications" value={kpis.totalApplications} />
          <MiniStat icon={<TrendingUp className="w-4 h-4 text-[#159447]" />} label="Filled Shifts" value={kpis.filledShifts} />
          <MiniStat icon={<Star className="w-4 h-4 text-[#29B6F6]" />} label="Total Reviews" value={kpis.totalReviews} />
          <MiniStat icon={<Building2 className="w-4 h-4 text-[#0288D1]" />} label="Active Facilities" value={kpis.activeFacilities} />
        </div>
      </div>
    </div>
  );
}

function Kpi({ icon, label, value, sub, color }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${color}`}>{icon}</div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-[11px] text-gray-400 mt-1">{sub}</p>
    </div>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">{title}</h3>
      {children}
    </div>
  );
}

function MiniStat({ icon, label, value }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg bg-gray-50 flex items-center justify-center">{icon}</div>
      <div>
        <p className="text-lg font-bold text-gray-900 leading-none">{value}</p>
        <p className="text-[11px] text-gray-500 mt-1">{label}</p>
      </div>
    </div>
  );
}