import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { MapPin, Clock, Calendar, ChevronRight, Bell, Check } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

const TABS = ['Upcoming', 'Past', 'Cancelled'];

const profColor = { CNA: '#2E1A47', LPN: '#0288D1', RN: '#2E1A47', PCA: '#159447', CMA: '#29B6F6', 'Medication Aide': '#29B6F6' };

function formatDateParts(dateStr) {
  if (!dateStr) return { month: '---', day: '--', weekday: '' };
  const d = new Date(dateStr + 'T00:00:00');
  return {
    month: d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
    day: String(d.getDate()),
    weekday: d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(),
  };
}

function shiftTypeLabel(t) {
  return t === 'Day' ? 'Day Shift' : t === 'Evening' ? 'Evening Shift' : t === 'Night' ? 'Night Shift' : t + ' Shift';
}

export default function MyShifts() {
  const [tab, setTab] = useState('Upcoming');
  const [assignments, setAssignments] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [cancelled, setCancelled] = useState([]);
  const [shiftsMap, setShiftsMap] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.entities.ShiftApplication.filter({ application_status: 'assigned' }, '-applied_at', 30).catch(() => []),
      api.entities.Timesheet.filter({ status: { $in: ['completed', 'submitted', 'approved'] } }, '-shift_date', 30).catch(() => []),
      api.entities.ShiftApplication.filter({ application_status: { $in: ['withdrawn', 'declined'] } }, '-applied_at', 20).catch(() => []),
    ]).then(([apps, ts, cancelledApps]) => {
      // A shift should appear at most once per caregiver account — dedupe by shift id.
      const seen = new Set();
      const dedupedApps = (apps || []).filter(a => {
        const key = a.shift_id || a.id;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      setAssignments(dedupedApps);
      setTimesheets(ts || []);
      setCancelled(cancelledApps || []);
      // Fetch shift details for upcoming assignments
      const shiftIds = [...new Set(dedupedApps.map(a => a.shift_id).filter(Boolean))];
      if (shiftIds.length) {
        Promise.all(shiftIds.map(id => api.entities.Shift.get(id).catch(() => null)))
          .then(shifts => {
            const map = {};
            shifts.forEach(s => { if (s) map[s.id] = s; });
            setShiftsMap(map);
          });
      }
    }).finally(() => setLoading(false));
  }, []);

  // Compute stats from timesheets
  const now = new Date();
  const weekStart = new Date(now); weekStart.setDate(now.getDate() - now.getDay());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const thisWeek = timesheets.filter(t => t.shift_date && new Date(t.shift_date + 'T00:00:00') >= weekStart);
  const thisMonth = timesheets.filter(t => t.shift_date && new Date(t.shift_date + 'T00:00:00') >= monthStart);
  const totalEarnings = timesheets.reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);
  const totalHours = timesheets.reduce((s, t) => s + (t.hours_worked || 0), 0);

  const stats = [
    { label: 'This Week', value: String(thisWeek.length), sub: 'Shifts', color: 'text-[#2E1A47]', bg: 'bg-purple-50', icon: '📅' },
    { label: 'This Month', value: String(thisMonth.length), sub: 'Shifts', color: 'text-[#0288D1]', bg: 'bg-blue-50', icon: '⏰' },
    { label: 'Earnings', value: `$${totalEarnings.toFixed(0)}`, sub: 'Net', color: 'text-[#159447]', bg: 'bg-green-50', icon: '💰' },
    { label: 'Hours', value: totalHours.toFixed(0), sub: 'Total', color: 'text-blue-600', bg: 'bg-blue-50', icon: '📊' },
  ];

  const upcomingList = assignments.map(a => {
    const shift = shiftsMap[a.shift_id] || {};
    const dp = formatDateParts(a.shift_date || shift.date);
    const start = shift.start_time || '';
    const end = shift.end_time || '';
    const hours = shift.duration_hours || 8;
    return {
      id: a.shift_id || a.id,
      facility: a.facility_name,
      position: a.position,
      location: `${shift.city || ''}, ${shift.state || ''}`.replace(/^,\s*/, '') || '—',
      month: dp.month, day: dp.day, weekday: dp.weekday,
      time: start && end ? `${start} - ${end} (${hours}h)` : '',
      pay: shift.hourly_rate || 0,
      shiftType: shiftTypeLabel(shift.shift_type || 'Day'),
      action: 'Check In',
      ready: !!a.ready_confirmed,
    };
  });

  const pastList = timesheets.map(t => {
    const dp = formatDateParts(t.shift_date);
    return {
      id: t.id,
      facility: t.facility_name,
      position: t.position,
      month: dp.month, day: dp.day,
      time: t.clock_in_time && t.clock_out_time
        ? `${new Date(t.clock_in_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} - ${new Date(t.clock_out_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
        : '',
      pay: (t.net_pay || t.gross_pay || 0).toFixed(0),
      hours: (t.hours_worked || 0).toFixed(1),
    };
  });

  const cancelledList = cancelled.map(a => {
    const dp = formatDateParts(a.shift_date);
    return {
      id: a.id,
      facility: a.facility_name,
      position: a.position,
      month: dp.month, day: dp.day,
      status: a.application_status,
    };
  });

  const activeList = tab === 'Upcoming' ? upcomingList : tab === 'Past' ? pastList : cancelledList;

  return (
    <div className="flex flex-col bg-white min-h-screen">
      {/* Header */}
      <div className="bg-[#0288D1] px-4 pt-4 pb-4">
        <div className="flex items-center justify-between mb-2">
          <ZeypointLogo to="/app" size={26} />
          <div className="flex items-center gap-4">
            <NavIconBtn icon={Calendar} label="Calendar" />
            <Link to="/app/notifications" className="flex flex-col items-center relative">
              <Bell className="w-5 h-5 text-white" />
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-white text-[#0288D1] rounded-full text-[9px] font-bold flex items-center justify-center">2</span>
              <span className="text-white/80 text-[9px] mt-0.5">Alerts</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="px-4 pt-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">My Shifts</h1>
        <p className="text-sm text-gray-500 mb-4">View and manage your upcoming and past shifts.</p>

        {/* Tabs */}
        <div className="flex bg-gray-100 rounded-full p-1 mb-4">
          {TABS.map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 text-sm font-semibold rounded-full transition-colors ${tab === t ? 'bg-[#2E1A47] text-white' : 'text-gray-500'}`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-2 mb-4">
          {stats.map(s => (
            <div key={s.label} className={`${s.bg} rounded-xl p-2 text-center`}>
              <div className="text-lg">{s.icon}</div>
              <p className={`text-sm font-bold ${s.color}`}>{s.value}</p>
              <p className="text-[9px] text-gray-500">{s.sub}</p>
            </div>
          ))}
        </div>

        {/* Section header */}
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-gray-900">{tab === 'Upcoming' ? 'Upcoming Shifts' : tab === 'Past' ? 'Past Shifts' : 'Cancelled Shifts'}</h3>
          <Link to="/app/time-tracking" className="text-xs text-[#0288D1] font-semibold flex items-center gap-1">
            Time Tracking <ChevronRight className="w-3 h-3" />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">{[1,2].map(i => <div key={i} className="h-28 bg-gray-100 rounded-2xl animate-pulse" />)}</div>
        ) : activeList.length === 0 ? (
          <div className="border border-gray-200 rounded-2xl p-6 text-center mb-4">
            <p className="text-3xl mb-2">{tab === 'Upcoming' ? '📋' : tab === 'Past' ? '📅' : '✅'}</p>
            <p className="text-sm font-semibold text-gray-700">
              {tab === 'Upcoming' ? 'No upcoming shifts' : tab === 'Past' ? 'No completed shifts yet' : 'No cancelled shifts'}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {tab === 'Upcoming' ? 'Assigned shifts will appear here.' : tab === 'Past' ? 'Completed timesheets will show here.' : 'Withdrawn or declined applications will show here.'}
            </p>
          </div>
        ) : tab === 'Upcoming' ? (
          <div className="space-y-3 mb-4">
            {activeList.map(s => <UpcomingCard key={s.id} shift={s} />)}
          </div>
        ) : tab === 'Past' ? (
          <div className="space-y-2 mb-4">
            {activeList.map(a => (
              <div key={a.id} className="flex items-center gap-3 py-2 border-b border-gray-100">
                <div className="w-10 text-center">
                  <p className="text-[10px] text-[#0288D1] font-bold uppercase">{a.month}</p>
                  <p className="text-base font-bold text-gray-900">{a.day}</p>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-900">{a.facility}</p>
                  <p className="text-xs text-gray-500">{a.position} {a.time ? `• ${a.time}` : ''}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-[#159447]">${a.pay}</p>
                  <p className="text-[10px] text-gray-400">{a.hours} hrs</p>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2 mb-4">
            {activeList.map(a => (
              <div key={a.id} className="flex items-center gap-3 py-2 border-b border-gray-100">
                <div className="w-10 text-center">
                  <p className="text-[10px] text-gray-400 font-bold uppercase">{a.month}</p>
                  <p className="text-base font-bold text-gray-400">{a.day}</p>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-500">{a.facility}</p>
                  <p className="text-xs text-gray-400">{a.position}</p>
                </div>
                <span className="text-[10px] font-semibold bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full capitalize">{a.status}</span>
              </div>
            ))}
          </div>
        )}

        {/* Performance banner */}
        <div className="flex items-center justify-between bg-purple-50 rounded-2xl p-4 mb-4">
          <div>
            <span className="text-lg">🏆</span>
            <p className="text-sm font-bold text-[#2E1A47] mt-1">{totalHours > 0 ? `You've worked ${totalHours.toFixed(0)} hours!` : "Let's get started!"}</p>
            <p className="text-xs text-gray-500">{timesheets.length > 0 ? `You've completed ${timesheets.length} shift${timesheets.length !== 1 ? 's' : ''}. Keep it up!` : 'Pick up your first shift to start earning.'}</p>
          </div>
          <Link to="/app/performance" className="shrink-0 ml-2 px-3 py-2 border border-[#2E1A47] text-[#2E1A47] text-xs font-semibold rounded-xl">Performance</Link>
        </div>
      </div>
    </div>
  );
}

function UpcomingCard({ shift }) {
  return (
    <Link to={`/app/shifts/${shift.id}`} className="block border border-gray-200 rounded-2xl p-4 shadow-sm">
    <div className="flex items-start gap-3">
        <div className="text-center w-10 shrink-0">
          <p className="text-[10px] font-bold text-gray-500 uppercase">{shift.month}</p>
          <p className="text-xl font-bold text-gray-900">{shift.day}</p>
          <p className="text-[9px] text-gray-400">{shift.weekday}</p>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-bold text-sm text-gray-900 truncate">{shift.facility}</p>
            <span className="text-[10px] font-bold text-white px-1.5 py-0.5 rounded-full shrink-0" style={{ backgroundColor: profColor[shift.position] || '#2E1A47' }}>{shift.position}</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
            <MapPin className="w-3 h-3" /> {shift.location}
          </div>
          {shift.time && (
            <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
              <Clock className="w-3 h-3" /> {shift.time}
            </div>
          )}
          {shift.pay > 0 && <p className="text-xs text-[#159447] font-bold mt-1">${shift.pay}/hr</p>}
        </div>
        <ChevronRight className="w-4 h-4 text-gray-300 shrink-0 mt-1" />
      </div>
      <div className="flex items-center gap-2 mt-3">
        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${shift.shiftType === 'Day Shift' ? 'bg-yellow-100 text-yellow-700' : shift.shiftType === 'Evening Shift' ? 'bg-blue-100 text-[#0288D1]' : 'bg-indigo-100 text-indigo-700'}`}>{shift.shiftType}</span>
        {shift.ready && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-100 text-[#159447] flex items-center gap-1"><Check className="w-2.5 h-2.5" /> Ready</span>}
        <Link to={`/app/shifts/${shift.id}`} className="ml-auto px-3 py-1.5 bg-white border border-gray-200 text-gray-600 text-xs font-semibold rounded-lg">Details</Link>
        <Link to="/app/time-tracking" className="px-3 py-1.5 bg-[#2E1A47] text-white text-xs font-semibold rounded-lg">{shift.action}</Link>
      </div>
    </Link>
  );
}



function NavIconBtn({ icon: Icon, label }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <Icon className="w-5 h-5 text-white" />
      <span className="text-white/80 text-[9px]">{label}</span>
    </div>
  );
}