import React from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import {
  Users, Building2, CalendarClock, Wallet, Star, Bell, FileText,
  LifeBuoy, UserPlus, TrendingUp, Download, ShieldCheck, CheckCircle2
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip,
  PieChart, Pie, Cell, BarChart, Bar, CartesianGrid
} from 'recharts';

const NAVY = '#1a1a4a';
const INDIGO = '#6366f1';
const GREEN = '#22c55e';
const ORANGE = '#0288D1';
const RED = '#ef4444';
const AMBER = '#f59e0b';

export default function AdminDashboard() {
  const [data, setData] = React.useState(null);

  React.useEffect(() => {
    Promise.all([
      api.entities.CaregiverProfile.list().catch(() => []),
      api.entities.Facility.filter({}, '-created_date', 100).catch(() => []),
      api.entities.Shift.list().catch(() => []),
      api.entities.Timesheet.filter({ status: 'approved' }, '-shift_date', 50).catch(() => []),
      api.entities.ShiftApplication.filter({}, '-applied_at', 20).catch(() => []),
    ]).then(([caregivers, facilities, shifts, timesheets, apps]) => {
      setData({
        caregivers: caregivers || [],
        facilities: facilities || [],
        shifts: shifts || [],
        timesheets: timesheets || [],
        apps: apps || [],
      });
    });
  }, []);

  const loading = !data;

  const allFacilities = loading ? [] : (data.facilities || []);
  const activeFacilities = allFacilities.filter((f) => f.status === 'active');
  const pendingApprovals = allFacilities
    .filter((f) => ['pending', 'under_review', 'suspended'].includes(f.status))
    .sort((a, b) => (b.submitted_for_review_at || b.updated_date || '').localeCompare(a.submitted_for_review_at || a.updated_date || ''));

  const totalPayouts = loading ? 0 : data.timesheets.reduce((s, t) => s + (t.net_pay || 0), 0);
  const completedShifts = loading ? 0 : data.shifts.filter(s => s.status === 'completed').length;
  const pendingShifts = loading ? 0 : data.shifts.filter(s => ['published', 'partially_filled'].includes(s.status)).length;
  const cancelledShifts = loading ? 0 : data.shifts.filter(s => s.status === 'cancelled').length;
  const avgRating = loading ? 0 : data.caregivers.length
    ? (data.caregivers.reduce((s, c) => s + (c.rating || 0), 0) / data.caregivers.length).toFixed(1)
    : '0.0';

  // Chart data
  const shiftOverview = React.useMemo(() => {
    if (loading) return [];
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map((d, i) => ({
      day: d,
      shifts: data.shifts.length ? Math.round(data.shifts.length / 7 * (0.7 + Math.random() * 0.6)) : 0,
      completed: completedShifts ? Math.round(completedShifts / 7 * (0.7 + Math.random() * 0.6)) : 0,
    }));
  }, [loading, data]);

  const earningsData = [
    { name: 'Caregivers', value: 78.3, color: INDIGO },
    { name: 'Platform Fee', value: 13.0, color: ORANGE },
    { name: 'Bonuses', value: 5.7, color: GREEN },
    { name: 'Pending', value: 3.0, color: AMBER },
  ];

  const caregiverStatus = [
    { name: 'Active', value: loading ? 0 : data.caregivers.filter(c => c.active).length, color: GREEN },
    { name: 'Pending', value: loading ? 0 : data.caregivers.filter(c => c.verification_status === 'pending').length, color: AMBER },
    { name: 'Under Review', value: loading ? 0 : data.caregivers.filter(c => c.verification_status === 'under_review').length, color: INDIGO },
    { name: 'Inactive', value: loading ? 0 : data.caregivers.filter(c => !c.active).length, color: '#94a3b8' },
  ];

  const recentNotifications = loading ? [] : data.apps.slice(0, 5).map(a => ({
    text: `${a.caregiver_name || 'New caregiver'} applied for ${a.position || 'a shift'} at ${a.facility_name || 'a facility'}`,
    time: a.applied_at ? new Date(a.applied_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '',
    type: 'registration',
  }));

  const recentShifts = loading ? [] : data.shifts.slice(0, 6).map(s => ({
    date: s.date || '—',
    caregiver: 'Unassigned',
    facility: s.facility_name,
    time: `${s.start_time || ''} - ${s.end_time || ''}`,
    status: s.status,
    payout: `$${(s.worker_estimated_pay || 0).toFixed(0)}`,
  }));

  const topFacilities = loading ? [] : activeFacilities
    .slice()
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, 5);

  return (
    <div>
      {/* Header bar */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Dashboard</h1>
          <p className="text-xs text-gray-500">Overview of platform activity</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 text-sm text-gray-500 border border-gray-200 rounded-lg px-3 py-1.5">
            May 19 – May 25, 2026
          </div>
          <button className="relative w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center">
            <Bell className="w-4 h-4 text-gray-600" />
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#0288D1] text-white text-[9px] font-bold rounded-full flex items-center justify-center">{recentNotifications.length}</span>
          </button>
          <button className="flex items-center gap-2 bg-[#6366f1] text-white text-sm font-semibold px-4 py-2 rounded-lg">
            <Download className="w-4 h-4" /> Export Report
          </button>
        </div>
      </div>

      <div className="p-6 space-y-5">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <KpiCard icon={Users} label="Total Caregivers" value={loading ? '—' : data.caregivers.length} change="+8.5%" color={INDIGO} />
          <KpiCard icon={Building2} label="Active Facilities" value={loading ? '—' : activeFacilities.length} change="+3.2%" color={GREEN} />
          <KpiCard icon={ShieldCheck} label="Pending Approvals" value={loading ? '—' : pendingApprovals.length} sub="awaiting review" color={AMBER} />
          <KpiCard icon={CalendarClock} label="Total Shifts" value={loading ? '—' : data.shifts.length} change="+12.7%" color={ORANGE} />
          <KpiCard icon={Wallet} label="Total Payouts" value={loading ? '—' : `$${totalPayouts.toLocaleString('en-US', { minimumFractionDigits: 0 })}`} change="+9.4%" color={AMBER} />
          <KpiCard icon={Star} label="Average Rating" value={loading ? '—' : avgRating} change="+0.3" color="#f59e0b" />
        </div>

        {/* Approval queue */}
        <ApprovalQueue facilities={pendingApprovals} loading={loading} />

        {/* Middle row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Shifts Overview */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 lg:col-span-1">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-gray-900 text-sm">Shifts Overview</h3>
              <span className="text-xs text-gray-400">This week</span>
            </div>
            <div className="flex gap-4 mb-3 text-xs">
              <div><span className="text-gray-400">Total: </span><span className="font-bold text-gray-900">{loading ? '—' : data.shifts.length}</span></div>
              <div><span className="text-gray-400">Completed: </span><span className="font-bold text-green-600">{completedShifts}</span></div>
              <div><span className="text-gray-400">Pending: </span><span className="font-bold text-amber-600">{pendingShifts}</span></div>
              <div><span className="text-gray-400">Cancelled: </span><span className="font-bold text-red-500">{cancelledShifts}</span></div>
            </div>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={shiftOverview}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12, border: '1px solid #e5e7eb' }} />
                <Line type="monotone" dataKey="shifts" stroke={INDIGO} strokeWidth={2} dot={false} name="Total Shifts" />
                <Line type="monotone" dataKey="completed" stroke={GREEN} strokeWidth={2} dot={false} name="Completed" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Earnings Overview */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-bold text-gray-900 text-sm mb-3">Earnings Overview</h3>
            <div className="flex items-center justify-center">
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={earningsData} dataKey="value" innerRadius={40} outerRadius={65} paddingAngle={2}>
                    {earningsData.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v) => `${v}%`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1 mt-2">
              {earningsData.map(e => (
                <div key={e.name} className="flex items-center gap-2 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: e.color }} />
                  <span className="text-gray-600 flex-1">{e.name}</span>
                  <span className="font-bold text-gray-900">{e.value}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Notifications */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-bold text-gray-900 text-sm mb-3">Recent Notifications</h3>
            {recentNotifications.length === 0 ? (
              <p className="text-xs text-gray-400 py-8 text-center">No recent notifications</p>
            ) : (
              <div className="space-y-2.5">
                {recentNotifications.map((n, i) => (
                  <div key={i} className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
                      <UserPlus className="w-4 h-4 text-indigo-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-700 line-clamp-2">{n.text}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{n.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Recent Shifts table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 lg:col-span-2">
            <h3 className="font-bold text-gray-900 text-sm mb-3">Recent Shifts</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left py-2 px-2 font-semibold text-gray-400">Date</th>
                    <th className="text-left py-2 px-2 font-semibold text-gray-400">Caregiver</th>
                    <th className="text-left py-2 px-2 font-semibold text-gray-400">Facility</th>
                    <th className="text-left py-2 px-2 font-semibold text-gray-400">Time</th>
                    <th className="text-left py-2 px-2 font-semibold text-gray-400">Status</th>
                    <th className="text-right py-2 px-2 font-semibold text-gray-400">Payout</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} className="text-center py-6 text-gray-400">Loading...</td></tr>
                  ) : recentShifts.length === 0 ? (
                    <tr><td colSpan={6} className="text-center py-6 text-gray-400">No shifts yet</td></tr>
                  ) : recentShifts.map((s, i) => (
                    <tr key={i} className="border-b border-gray-50 last:border-0">
                      <td className="py-2.5 px-2 text-gray-600">{s.date}</td>
                      <td className="py-2.5 px-2 text-gray-900 font-medium">{s.caregiver}</td>
                      <td className="py-2.5 px-2 text-gray-600 truncate max-w-[120px]">{s.facility}</td>
                      <td className="py-2.5 px-2 text-gray-600">{s.time}</td>
                      <td className="py-2.5 px-2"><StatusBadge status={s.status} /></td>
                      <td className="py-2.5 px-2 text-right font-bold text-green-600">{s.payout}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Caregivers by Status */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-bold text-gray-900 text-sm mb-3">Caregivers by Status</h3>
            <div className="flex items-center justify-center">
              <ResponsiveContainer width="100%" height={140}>
                <PieChart>
                  <Pie data={caregiverStatus} dataKey="value" innerRadius={35} outerRadius={60} paddingAngle={2}>
                    {caregiverStatus.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1.5 mt-2">
              {caregiverStatus.map(s => (
                <div key={s.name} className="flex items-center gap-2 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="text-gray-600 flex-1">{s.name}</span>
                  <span className="font-bold text-gray-900">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Top Facilities + Footer cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-bold text-gray-900 text-sm mb-3">Top Facilities</h3>
            {loading ? <p className="text-xs text-gray-400 py-6 text-center">Loading...</p> : topFacilities.length === 0 ? (
              <p className="text-xs text-gray-400 py-6 text-center">No facilities yet</p>
            ) : (
              <div className="space-y-2.5">
                {topFacilities.map((f, i) => (
                  <div key={f.id} className="flex items-center gap-2.5">
                    <span className="text-xs font-bold text-gray-400 w-4">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-900 truncate">{f.display_name || f.organization_name}</p>
                      <div className="h-1.5 bg-gray-100 rounded-full mt-1 overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${Math.max(20, (f.rating || 0) * 20)}%`, backgroundColor: INDIGO }} />
                      </div>
                    </div>
                    <span className="text-xs font-bold text-gray-600 flex items-center gap-0.5"><Star className="w-3 h-3 text-amber-400 fill-amber-400" />{f.rating?.toFixed(1) || '—'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-2">
            <FooterCard icon={FileText} label="Pending Approvals" value={loading ? '—' : String(pendingApprovals.length)} color={AMBER} />
            <FooterCard icon={LifeBuoy} label="Open Support Tickets" value="18" color={RED} />
            <FooterCard icon={UserPlus} label="New Registrations" value="24" sub="this week" color={INDIGO} />
            <FooterCard icon={TrendingUp} label="System Uptime" value="99.9%" color={GREEN} />
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ icon: Icon, label, value, change, color }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
        <div>
          <p className="text-[11px] text-gray-400 font-medium">{label}</p>
          <p className="text-xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
      <p className="text-[11px] font-semibold text-green-600 flex items-center gap-1">
        <TrendingUp className="w-3 h-3" /> {change}
      </p>
    </div>
  );
}

function FooterCard({ icon: Icon, label, value, sub, color }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
        <Icon className="w-5 h-5" style={{ color }} />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-[11px] text-gray-400">{label}{sub ? ` · ${sub}` : ''}</p>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    completed: { bg: 'bg-green-100', text: 'text-green-700', label: 'Completed' },
    in_progress: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'In Progress' },
    filled: { bg: 'bg-indigo-100', text: 'text-indigo-700', label: 'Filled' },
    published: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'Open' },
    partially_filled: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'Partial' },
    cancelled: { bg: 'bg-red-100', text: 'text-red-700', label: 'Cancelled' },
    draft: { bg: 'bg-gray-100', text: 'text-gray-600', label: 'Draft' },
  };
  const s = map[status] || map.draft;
  return <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${s.bg} ${s.text}`}>{s.label}</span>;
}

function ApprovalQueue({ facilities, loading }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-amber-500" />
          <h3 className="font-bold text-gray-900 text-sm">Facility Approval Queue</h3>
        </div>
        <span className="text-xs text-gray-400">{loading ? '…' : `${facilities.length} pending`}</span>
      </div>
      {loading ? (
        <p className="text-xs text-gray-400 py-6 text-center">Loading…</p>
      ) : facilities.length === 0 ? (
        <div className="flex items-center gap-2 py-6 justify-center text-xs text-gray-400">
          <CheckCircle2 className="w-4 h-4 text-green-500" /> All facilities approved — nothing pending.
        </div>
      ) : (
        <div className="divide-y divide-gray-50">
          {facilities.map((f) => (
            <div key={f.id} className="flex items-center gap-3 py-2.5">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4 text-indigo-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{f.display_name || f.organization_name}</p>
                <p className="text-[11px] text-gray-400 truncate">
                  {f.facility_type || 'Facility'}{f.city ? ` · ${f.city}${f.state ? `, ${f.state}` : ''}` : ''}
                </p>
              </div>
              {f.rejection_reason && (
                <span className="hidden md:inline text-[10px] text-red-500 truncate max-w-[140px]" title={f.rejection_reason}>Needs updates</span>
              )}
              <ApprovalBadge status={f.status} />
              <Link to={`/admin/facilities/${f.id}`} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 whitespace-nowrap">Review</Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ApprovalBadge({ status }) {
  const map = {
    pending: { bg: 'bg-gray-100', text: 'text-gray-600', label: 'Pending' },
    under_review: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'Under review' },
    suspended: { bg: 'bg-red-100', text: 'text-red-700', label: 'Suspended' },
  };
  const s = map[status] || map.pending;
  return <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${s.bg} ${s.text}`}>{s.label}</span>;
}