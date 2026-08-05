import React, { useEffect, useState } from 'react';
import { api } from '@/api/apiClient';
import { Loader2, CalendarClock, FileClock, Users2 } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, Legend
} from 'recharts';

const ACTIVE_STATUSES = [
  'published', 'accepting_applications', 'partially_filled', 'filled',
  'assigned', 'confirmed', 'on_the_way', 'checked_in', 'in_progress',
];

function fmtKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function dayLabel(d) {
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' });
}

export default function AdminSummaryDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [shifts, apps] = await Promise.all([
          api.entities.Shift.list('-date', 200).catch(() => []),
          api.entities.ShiftApplication.list('-applied_at', 200).catch(() => []),
        ]);
        setData({ shifts: shifts || [], apps: apps || [] });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const real = data ? data.shifts.filter((s) => s.fictional === false) : [];
  const activeShifts = real.filter((s) => ACTIVE_STATUSES.includes(s.status));
  const pendingApps = data ? data.apps.filter((a) => !a.status || ['pending', 'applied'].includes(a.status)) : [];

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today); d.setDate(d.getDate() + i); return d;
  });
  const dayKeys = days.map(fmtKey);

  const activeByDay = days.map((d, i) => ({
    day: dayLabel(d),
    active: activeShifts.filter((s) => s.date === dayKeys[i]).length,
  }));

  const appsByDay = days.map((d, i) => ({
    day: dayLabel(d),
    applications: pendingApps.filter((a) => (a.applied_at || '').slice(0, 10) === dayKeys[i]).length,
  }));

  const staffingByDay = days.map((d, i) => {
    const dayShifts = real.filter((s) => s.date === dayKeys[i]);
    const required = dayShifts.reduce((s, x) => s + ((x.openings || 0) + (x.filled || 0)), 0);
    const assigned = dayShifts.reduce((s, x) => s + (x.filled || 0), 0);
    return { day: dayLabel(d), required, assigned };
  });

  const totalRequired = staffingByDay.reduce((s, x) => s + x.required, 0);
  const totalAssigned = staffingByDay.reduce((s, x) => s + x.assigned, 0);
  const fillRate = totalRequired ? Math.round((totalAssigned / totalRequired) * 100) : 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-gray-900">Summary Dashboard</h1>
        <p className="text-sm text-gray-500">Platform staffing activity for the week ahead</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Kpi icon={CalendarClock} label="Total Active Shifts" value={loading ? '—' : activeShifts.length} color="#6366f1" />
        <Kpi icon={FileClock} label="Pending Applications" value={loading ? '—' : pendingApps.length} color="#0288D1" />
        <Kpi icon={Users2} label="Weekly Fill Rate" value={loading ? '—' : `${fillRate}%`} color="#22c55e" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Active Shifts This Week" subtitle="Published through in-progress shifts by day">
          {loading ? <Load /> : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={activeByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12, border: '1px solid #e5e7eb' }} />
                <Bar dataKey="active" name="Active shifts" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Pending Applications This Week" subtitle="Applications awaiting review by day">
          {loading ? <Load /> : (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={appsByDay}>
                <defs>
                  <linearGradient id="appsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0288D1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0288D1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12, border: '1px solid #e5e7eb' }} />
                <Area type="monotone" dataKey="applications" name="Applications" stroke="#0288D1" fill="url(#appsGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Staffing Levels This Week" subtitle="Required vs assigned headcount by day" full>
          {loading ? <Load /> : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={staffingByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12, border: '1px solid #e5e7eb' }} />
                <Legend />
                <Bar dataKey="required" name="Required" fill="#e5e7eb" radius={[6, 6, 0, 0]} />
                <Bar dataKey="assigned" name="Assigned" fill="#22c55e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
      <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
        <Icon className="w-6 h-6" style={{ color }} />
      </div>
      <div>
        <p className="text-xs text-gray-500 font-medium">{label}</p>
        <p className="text-2xl font-extrabold text-gray-900">{value}</p>
      </div>
    </div>
  );
}

function ChartCard({ title, subtitle, children, full }) {
  return (
    <div className={`bg-white rounded-xl border border-gray-100 shadow-sm p-5 ${full ? 'lg:col-span-2' : ''}`}>
      <h3 className="font-bold text-gray-900 text-sm">{title}</h3>
      <p className="text-xs text-gray-400 mb-4">{subtitle}</p>
      {children}
    </div>
  );
}

function Load() {
  return (
    <div className="h-[260px] flex items-center justify-center text-gray-400">
      <Loader2 className="w-6 h-6 animate-spin" />
    </div>
  );
}