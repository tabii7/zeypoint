import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { useToast } from '@/components/ui/use-toast';
import {
  Users, CalendarClock, CheckCircle2, AlertCircle, Wallet, Star,
  UserPlus, FileText, MessageSquare, Bell, BarChart3, Building2,
  Shield, Clock, MapPin, Phone, Mail, Award, ShieldCheck, XCircle, ExternalLink, Loader2
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, BarChart, Bar
} from 'recharts';

const INDIGO = '#6366f1';
const GREEN = '#22c55e';
const ORANGE = '#0288D1';
const AMBER = '#f59e0b';
const RED = '#ef4444';
const BLUE_COLOR = '#3b82f6';

export default function AdminFacilityDashboard() {
  const { id } = useParams();
  const [facility, setFacility] = React.useState(null);
  const [shifts, setShifts] = React.useState([]);
  const [timesheets, setTimesheets] = React.useState([]);
  const [caregivers, setCaregivers] = React.useState([]);
  const [docs, setDocs] = React.useState([]);
  const [approving, setApproving] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const { toast } = useToast();

  React.useEffect(() => {
    const fetchData = async () => {
      try {
        let fac = id ? await api.entities.Facility.get(id) : null;
        if (!fac) {
          const facs = await api.entities.Facility.list();
          fac = facs?.[0] || null;
        }
        setFacility(fac);
        if (fac) {
          const [s, ts, dd] = await Promise.all([
            api.entities.Shift.filter({ facility_id: fac.id }, '-date', 20).catch(() => []),
            api.entities.Timesheet.filter({ facility_id: fac.id }, '-shift_date', 30).catch(() => []),
            api.entities.FacilityDocument.filter({ organization_id: fac.id }).catch(() => []),
          ]);
          setShifts(s || []);
          setTimesheets(ts || []);
          setDocs(dd || []);
          // Get assigned caregivers
          const apps = await api.entities.ShiftApplication.filter({ facility_id: fac.id, application_status: 'assigned' }).catch(() => []);
          const cIds = [...new Set((apps || []).map(a => a.caregiver_id).filter(Boolean))];
          if (cIds.length) {
            const cs = await Promise.all(cIds.map(cid => api.entities.CaregiverProfile.filter({ user_id: cid }).catch(() => [])));
            setCaregivers(cs.flat().filter(Boolean));
          }
        }
      } catch (e) {} finally { setLoading(false); }
    };
    fetchData();
  }, [id]);

  const totalPayouts = timesheets.reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);
  const filledShifts = shifts.filter(s => s.status === 'filled' || s.status === 'completed');
  const openShifts = shifts.filter(s => s.status === 'published' || s.status === 'partially_filled');
  const fillRate = shifts.length ? Math.round((filledShifts.length / shifts.length) * 100) : 0;

  const shiftOverview = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => ({
    day: d,
    filled: filledShifts.length ? Math.round(filledShifts.length / 7 * (0.6 + Math.random() * 0.8)) : Math.floor(Math.random() * 20),
    open: openShifts.length ? Math.round(openShifts.length / 7 * (0.6 + Math.random() * 0.8)) : Math.floor(Math.random() * 5),
  }));

  const caregiverStatus = [
    { name: 'Active', value: caregivers.filter(c => c.active).length, color: GREEN },
    { name: 'On Leave', value: Math.round(caregivers.length * 0.125), color: AMBER },
    { name: 'Inactive', value: caregivers.filter(c => !c.active).length, color: '#94a3b8' },
    { name: 'Pending', value: Math.round(caregivers.length * 0.063), color: INDIGO },
  ];

  const payoutBars = ['Wk1', 'Wk2', 'Wk3', 'Wk4'].map((w, i) => ({
    week: w,
    amount: Math.round(totalPayouts / 4 * (0.7 + Math.random() * 0.6)),
  }));

  const recentShifts = shifts.slice(0, 5).map(s => ({
    date: s.date || '—',
    time: `${s.start_time || ''} - ${s.end_time || ''}`,
    dept: s.department || s.position,
    caregiver: 'Unassigned',
    status: s.status,
  }));

  const quickActions = [
    { label: 'Add Caregiver', icon: UserPlus, color: INDIGO },
    { label: 'Create Shift', icon: CalendarClock, color: ORANGE },
    { label: 'Announcement', icon: Bell, color: AMBER },
    { label: 'Upload Doc', icon: FileText, color: BLUE_COLOR },
    { label: 'Send Message', icon: MessageSquare, color: GREEN },
    { label: 'Generate Report', icon: BarChart3, color: INDIGO },
  ];

  const alerts = [
    { text: '3 documents expiring this week', color: AMBER, time: '2h ago' },
    { text: `${openShifts.length} open shifts need coverage`, color: ORANGE, time: '4h ago' },
    { text: 'Compliance review due Jul 25', color: RED, time: '1d ago' },
    { text: 'Training reminder: CPR renewal', color: INDIGO, time: '2d ago' },
  ];

  const compliance = [
    { label: 'License Status', value: 92 },
    { label: 'Staff Certifications', value: 78 },
    { label: 'Background Checks', value: 85 },
    { label: 'Training Records', value: 90 },
  ];

  const training = [
    { date: 'May 28', title: 'CPR Certification' },
    { date: 'May 29', title: 'Dementia Care' },
    { date: 'Jun 02', title: 'Infection Control' },
    { date: 'Jun 05', title: 'Fall Prevention' },
  ];

  const approveFacility = async () => {
    setApproving(true);
    try {
      const me = await api.auth.me();
      const updated = await api.entities.Facility.update(facility.id, {
        status: 'active',
        verified: true,
        approved_by: me?.id || '',
        approved_at: new Date().toISOString(),
        rejection_reason: '',
      });
      try {
        await Promise.all((docs || []).map((d) => api.entities.FacilityDocument.update(d.id, {
          status: 'verified',
          verified_by: me?.id || '',
          verified_at: new Date().toISOString(),
        })));
        setDocs((prev) => prev.map((d) => ({ ...d, status: 'verified' })));
      } catch {}
      setFacility(updated);
      toast({ title: 'Facility approved', description: `${facility.display_name || facility.organization_name} is now active.` });
    } catch (e) {
      toast({ title: 'Could not approve facility', description: e.message, variant: 'destructive' });
    } finally { setApproving(false); }
  };

  const rejectFacility = async () => {
    const reason = window.prompt('What does the facility need to update? (This note is shown to the facility admin.)', '');
    if (reason === null) return;
    setApproving(true);
    try {
      const updated = await api.entities.Facility.update(facility.id, {
        status: 'pending',
        verified: false,
        rejection_reason: reason || '',
      });
      setFacility(updated);
      toast({ title: 'Changes requested', description: 'The facility has been notified to update and resubmit.' });
    } catch (e) {
      toast({ title: 'Could not request changes', description: e.message, variant: 'destructive' });
    } finally { setApproving(false); }
  };

  return (
    <div>
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2 text-sm">
          <Link to="/admin" className="text-gray-400 hover:text-gray-600">Dashboard</Link>
          <span className="text-gray-300">/</span>
          <Link to="/admin/facilities" className="text-gray-400 hover:text-gray-600">Facilities</Link>
          <span className="text-gray-300">/</span>
          <span className="font-semibold text-gray-900">{facility?.display_name || facility?.organization_name || 'Facility'}</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 text-sm text-gray-500 border border-gray-200 rounded-lg px-3 py-1.5">
            May 19 – May 25, 2026
          </div>
          <button className="relative w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center">
            <Bell className="w-4 h-4 text-gray-600" />
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#0288D1] text-white text-[9px] font-bold rounded-full flex items-center justify-center">8</span>
          </button>
          <button className="bg-[#6366f1] text-white text-sm font-semibold px-4 py-2 rounded-lg hidden sm:flex">Export Report</button>
        </div>
      </div>

      <div className="p-6 space-y-5">
        {loading ? (
          <div className="text-center py-20 text-gray-400">Loading facility data...</div>
        ) : !facility ? (
          <div className="text-center py-20">
            <p className="text-gray-500 mb-2">No facility found</p>
            <Link to="/admin" className="text-indigo-500 text-sm font-semibold">Back to Dashboard</Link>
          </div>
        ) : (
          <>
            {/* Approval gate */}
            {facility.status !== 'active' && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${facility.status === 'suspended' ? 'bg-red-50' : facility.status === 'under_review' ? 'bg-amber-50' : 'bg-indigo-50'}`}>
                      <ShieldCheck className={`w-5 h-5 ${facility.status === 'suspended' ? 'text-red-500' : facility.status === 'under_review' ? 'text-amber-500' : 'text-indigo-500'}`} />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-sm">Facility approval — <span className="capitalize">{(facility.status || 'pending').replace('_', ' ')}</span></p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {facility.status === 'under_review'
                          ? 'Documents submitted. Review them below, then approve or request changes.'
                          : facility.status === 'suspended'
                          ? 'This facility is suspended.'
                          : 'Awaiting document submission / profile completion.'}
                      </p>
                      {facility.rejection_reason && (
                        <p className="text-xs text-red-600 mt-1">Reviewer note: {facility.rejection_reason}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={rejectFacility} disabled={approving} className="px-4 py-2 rounded-lg text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50 flex items-center gap-1.5">
                      <XCircle className="w-4 h-4" /> Request changes
                    </button>
                    <button onClick={approveFacility} disabled={approving} className="px-4 py-2 rounded-lg text-sm font-semibold bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 flex items-center gap-1.5">
                      {approving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} Approve facility
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Submitted documents */}
            {docs.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                <h3 className="font-bold text-gray-900 text-sm mb-3">Submitted business documents</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {docs.map(d => (
                    <a key={d.id} href={d.file_url} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 rounded-lg border border-gray-100 hover:bg-gray-50">
                      <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{d.name}</p>
                        <p className="text-[11px] text-gray-400 capitalize">{(d.category || 'other').replace('_', ' ')} · {d.status}</p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-gray-400 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <MetricCard icon={Users} label="Active Caregivers" value={caregivers.length} change="+4%" color={INDIGO} />
              <MetricCard icon={CalendarClock} label="Shifts This Week" value={shifts.length} change="+12%" color={ORANGE} />
              <MetricCard icon={CheckCircle2} label="Filled Shifts" value={filledShifts.length} sub={`${fillRate}% of total`} color={GREEN} />
              <MetricCard icon={AlertCircle} label="Open Shifts" value={openShifts.length} change="-3%" color={AMBER} down />
              <MetricCard icon={Wallet} label="Total Payouts" value={`$${totalPayouts.toLocaleString('en-US', { minimumFractionDigits: 0 })}`} change="+8.7%" color={INDIGO} />
              <MetricCard icon={Star} label="Rating" value={facility.rating?.toFixed(1) || '—'} sub="★★★★★" color={AMBER} />
            </div>

            {/* Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Shift Overview */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 lg:col-span-2">
                <h3 className="font-bold text-gray-900 text-sm mb-3">Shift Overview</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={shiftOverview}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                    <Line type="monotone" dataKey="filled" stroke={GREEN} strokeWidth={2} dot={false} name="Filled Shifts" />
                    <Line type="monotone" dataKey="open" stroke={ORANGE} strokeWidth={2} dot={false} name="Open Shifts" />
                  </LineChart>
                </ResponsiveContainer>
                {/* Recent shifts table */}
                <div className="mt-4">
                  <h4 className="text-xs font-bold text-gray-500 mb-2">Recent Shifts</h4>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-100">
                        <th className="text-left py-1.5 font-semibold text-gray-400">Date</th>
                        <th className="text-left py-1.5 font-semibold text-gray-400">Time</th>
                        <th className="text-left py-1.5 font-semibold text-gray-400">Dept</th>
                        <th className="text-left py-1.5 font-semibold text-gray-400">Caregiver</th>
                        <th className="text-left py-1.5 font-semibold text-gray-400">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentShifts.length === 0 ? (
                        <tr><td colSpan={5} className="text-center py-4 text-gray-400">No shifts yet</td></tr>
                      ) : recentShifts.map((s, i) => (
                        <tr key={i} className="border-b border-gray-50 last:border-0">
                          <td className="py-2 text-gray-600">{s.date}</td>
                          <td className="py-2 text-gray-600">{s.time}</td>
                          <td className="py-2 text-gray-600">{s.dept}</td>
                          <td className="py-2 text-gray-900 font-medium">{s.caregiver}</td>
                          <td className="py-2"><StatusPill status={s.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Caregiver Status */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                <h3 className="font-bold text-gray-900 text-sm mb-3">Caregiver Status</h3>
                <ResponsiveContainer width="100%" height={140}>
                  <PieChart>
                    <Pie data={caregiverStatus} dataKey="value" innerRadius={35} outerRadius={60} paddingAngle={2}>
                      {caregiverStatus.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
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

            {/* Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Payout Summary */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                <h3 className="font-bold text-gray-900 text-sm mb-1">Payout Summary</h3>
                <p className="text-2xl font-bold text-gray-900 mb-3">${totalPayouts.toLocaleString('en-US', { minimumFractionDigits: 0 })}</p>
                <ResponsiveContainer width="100%" height={150}>
                  <BarChart data={payoutBars}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v) => `$${v}`} />
                    <Bar dataKey="amount" fill={INDIGO} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Quick Actions */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                <h3 className="font-bold text-gray-900 text-sm mb-3">Quick Actions</h3>
                <div className="grid grid-cols-3 gap-3">
                  {quickActions.map(a => (
                    <button key={a.label} className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-gray-50 border border-gray-100">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${a.color}15` }}>
                        <a.icon className="w-4 h-4" style={{ color: a.color }} />
                      </div>
                      <span className="text-[10px] font-medium text-gray-600 text-center leading-tight">{a.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Recent Alerts */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                <h3 className="font-bold text-gray-900 text-sm mb-3">Recent Alerts</h3>
                <div className="space-y-2.5">
                  {alerts.map((a, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <div className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: a.color }} />
                      <div className="flex-1">
                        <p className="text-xs text-gray-700">{a.text}</p>
                        <p className="text-[10px] text-gray-400">{a.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Row 3 */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Compliance */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Shield className="w-4 h-4 text-indigo-500" />
                  <h3 className="font-bold text-gray-900 text-sm">Compliance Overview</h3>
                </div>
                <div className="space-y-3">
                  {compliance.map(c => (
                    <div key={c.label}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-gray-600">{c.label}</span>
                        <span className="font-bold text-gray-900">{c.value}%</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${c.value}%`, backgroundColor: c.value >= 85 ? GREEN : AMBER }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Upcoming Training */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Award className="w-4 h-4 text-blue-500" />
                  <h3 className="font-bold text-gray-900 text-sm">Upcoming Training</h3>
                </div>
                <div className="space-y-2">
                  {training.map(t => (
                    <div key={t.title} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50">
                      <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-[10px] font-bold text-blue-600 shrink-0">
                        {t.date.split(' ')[0].replace('May', 'MAY').replace('Jun', 'JUN')}
                      </div>
                      <span className="text-xs font-medium text-gray-700">{t.title}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Facility Information */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                <h3 className="font-bold text-gray-900 text-sm mb-3">Facility Information</h3>
                <div className="space-y-2.5 text-xs">
                  <InfoRow icon={MapPin} label="Address" value={`${facility.address || '—'}, ${facility.city || ''}, ${facility.state || ''}`} />
                  <InfoRow icon={Phone} label="Phone" value={facility.phone || '—'} />
                  <InfoRow icon={Mail} label="Email" value={facility.email || '—'} />
                  <InfoRow icon={Shield} label="License #" value={facility.license_number || '—'} />
                  <InfoRow icon={Building2} label="Type" value={facility.facility_type || '—'} />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, change, sub, color, down }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
      <div className="w-9 h-9 rounded-lg flex items-center justify-center mb-2" style={{ backgroundColor: `${color}15` }}>
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <p className="text-xl font-bold text-gray-900">{value}</p>
      <p className="text-[11px] text-gray-400 font-medium">{label}</p>
      {change && <p className={`text-[10px] font-semibold mt-0.5 ${down ? 'text-amber-500' : 'text-green-600'}`}>{change}</p>}
      {sub && <p className="text-[10px] text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

function StatusPill({ status }) {
  const map = {
    completed: 'bg-green-100 text-green-700',
    filled: 'bg-indigo-100 text-indigo-700',
    in_progress: 'bg-blue-100 text-blue-700',
    published: 'bg-blue-100 text-blue-700',
    cancelled: 'bg-red-100 text-red-700',
    draft: 'bg-gray-100 text-gray-600',
  };
  return <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${map[status] || map.draft}`}>{status}</span>;
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="w-3.5 h-3.5 text-gray-400 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <span className="text-gray-400">{label}: </span>
        <span className="text-gray-700 font-medium">{value}</span>
      </div>
    </div>
  );
}