import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { Clock, LogIn, LogOut, Check, MapPin, Calendar, Play, Square, ChevronRight } from 'lucide-react';
import ShiftCheckInFlow from '@/components/zeypoint/ShiftCheckInFlow';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

export default function TimeTracking() {
  const [user, setUser] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [shiftsMap, setShiftsMap] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.auth.me().then(setUser).catch(() => {});
    api.entities.ShiftApplication.filter({ application_status: 'assigned' }, '-applied_at', 20)
      .then(async apps => {
        const a = apps || [];
        const _seenShifts = new Set();
        const deduped = a.filter(x => {
          const key = x.shift_id || x.id;
          if (_seenShifts.has(key)) return false;
          _seenShifts.add(key);
          return true;
        });
        setAssignments(deduped);
        // Fetch shift details for hourly rates
        const shiftIds = [...new Set(a.map(x => x.shift_id).filter(Boolean))];
        if (shiftIds.length) {
          const shifts = await Promise.all(shiftIds.map(id => api.entities.Shift.get(id).catch(() => null)));
          const map = {};
          shifts.forEach(s => { if (s) map[s.id] = s; });
          setShiftsMap(map);
        }
      })
      .catch(() => setAssignments([]));
    api.entities.Timesheet.filter({}, '-shift_date', 20)
      .then(ts => setTimesheets(ts || []))
      .catch(() => setTimesheets([]))
      .finally(() => setLoading(false));
  }, []);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todaysTimesheets = timesheets.filter(t => t.shift_date === todayStr || t.status === 'clocked_in');
  const activeClock = timesheets.find(t => t.status === 'clocked_in');
  const completedToday = todaysTimesheets.filter(t => t.status === 'completed' || t.status === 'submitted');

  const totalHours = completedToday.reduce((sum, t) => sum + (t.hours_worked || 0), 0);
  const totalPay = completedToday.reduce((sum, t) => sum + (t.net_pay || t.gross_pay || 0), 0);

  async function handleClockIn(assignment, coords) {
    const now = new Date().toISOString();
    const shift = shiftsMap[assignment.shift_id] || {};
    const rate = shift.hourly_rate || 25;
    await api.entities.Timesheet.create({
      shift_id: assignment.shift_id,
      caregiver_id: user?.id || 'current',
      caregiver_name: user?.full_name || 'You',
      facility_id: assignment.facility_id || '',
      facility_name: assignment.facility_name,
      position: assignment.position,
      shift_date: assignment.shift_date || todayStr,
      scheduled_start: shift.start_time || '',
      scheduled_end: shift.end_time || '',
      clock_in_time: now,
      clock_out_time: null,
      status: 'clocked_in',
      hourly_rate: rate,
      break_minutes: shift.break_minutes || 30,
      gross_pay: 0,
      net_pay: 0,
      clock_in_lat: coords?.lat,
      clock_in_lng: coords?.lng,
    }).catch(() => {});
    const fresh = await api.entities.Timesheet.filter({ status: 'clocked_in' }, '-shift_date', 10);
    setTimesheets(fresh || []);
  }

  async function handleReady(assignment) {
    await api.entities.ShiftApplication.update(assignment.id, {
      ready_confirmed: true,
      ready_confirmed_at: new Date().toISOString(),
    });
    const fresh = await api.entities.ShiftApplication.filter({ application_status: 'assigned' }, '-applied_at', 20).catch(() => []);
    setAssignments(fresh || []);
  }

  async function handleClockOut(timesheet) {
    const now = new Date().toISOString();
    const clockIn = new Date(timesheet.clock_in_time);
    const clockOut = new Date(now);
    const hoursWorked = Math.max(0, ((clockOut - clockIn) / 3600000));
    const breakMin = timesheet.break_minutes || 30;
    const netHours = Math.max(0, hoursWorked - breakMin / 60);
    const rate = timesheet.hourly_rate || 25;
    const gross = +(netHours * rate).toFixed(2);
    const net = +(gross * 0.88).toFixed(2);
    await api.entities.Timesheet.update(timesheet.id, {
      clock_out_time: now,
      hours_worked: +netHours.toFixed(2),
      gross_pay: gross,
      net_pay: net,
      status: 'completed',
    }).catch(() => {});
    const fresh = await api.entities.Timesheet.filter({}, '-shift_date', 20);
    setTimesheets(fresh || []);
  }

  return (
    <div className="flex flex-col bg-white min-h-screen">
      {/* Header */}
      <div className="bg-[#0288D1] px-4 pt-4 pb-4">
        <div className="flex items-center justify-between">
          <ZeypointLogo to="/app" size={26} />
          <div className="flex items-center gap-1 text-white text-xs font-semibold bg-white/20 px-3 py-1.5 rounded-full">
            <Clock className="w-3.5 h-3.5" /> Time Tracking
          </div>
        </div>
      </div>

      <div className="px-4 pt-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Time Tracking</h1>
        <p className="text-sm text-gray-500 mb-4">Clock in and out of your assigned shifts.</p>

        {/* Active clock-in banner */}
        {activeClock && (
          <div className="bg-gradient-to-br from-[#2E1A47] to-[#5A2AA8] rounded-2xl p-4 mb-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse" />
              <p className="text-white font-bold text-sm">Clocked In</p>
            </div>
            <p className="text-white/90 text-sm font-semibold">{activeClock.facility_name}</p>
            <p className="text-white/60 text-xs mt-0.5">{activeClock.position}</p>
            <div className="flex items-center gap-1 text-white/70 text-xs mt-1">
              <LogIn className="w-3 h-3" /> Started {activeClock.clock_in_time ? new Date(activeClock.clock_in_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : ''}
            </div>
            <button
              onClick={() => handleClockOut(activeClock)}
              className="w-full mt-3 flex items-center justify-center gap-2 py-2.5 bg-white text-[#2E1A47] text-sm font-bold rounded-xl"
            >
              <Square className="w-4 h-4 fill-current" /> Clock Out
            </button>
          </div>
        )}

        {/* Today summary */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <SummaryCard icon="⏱" label="Hours Today" value={totalHours.toFixed(1)} color="text-[#2E1A47]" bg="bg-purple-50" />
          <SummaryCard icon="💰" label="Earned Today" value={`$${totalPay.toFixed(0)}`} color="text-[#159447]" bg="bg-green-50" />
          <SummaryCard icon="✅" label="Shifts Done" value={String(completedToday.length)} color="text-[#0288D1]" bg="bg-blue-50" />
        </div>

        {/* Assigned shifts */}
        <h3 className="font-bold text-gray-900 mb-2">Your Assigned Shifts</h3>
        {loading ? (
          <div className="space-y-3">{[1,2].map(i => <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />)}</div>
        ) : assignments.length === 0 ? (
          <div className="border border-gray-200 rounded-2xl p-6 text-center mb-4">
            <p className="text-3xl mb-2">📋</p>
            <p className="text-sm font-semibold text-gray-700">No assigned shifts yet</p>
            <p className="text-xs text-gray-400 mt-1">Assigned shifts will appear here for clock-in.</p>
          </div>
        ) : (
          <div className="space-y-3 mb-4">
            {assignments.map(a => {
              const shift = shiftsMap[a.shift_id] || { date: a.shift_date, start_time: '', end_time: '', hourly_rate: 25 };
              const ts = timesheets.find(t => t.shift_id === a.shift_id && t.status === 'clocked_in') || null;
              return (
                <ShiftCheckInFlow
                  key={a.id}
                  shift={shift}
                  assignment={a}
                  activeTimesheet={ts}
                  onReady={() => handleReady(a)}
                  onClockIn={(coords) => handleClockIn(a, coords)}
                  onClockOut={() => handleClockOut(ts)}
                />
              );
            })}
          </div>
        )}

        {/* Recent timesheets */}
        <h3 className="font-bold text-gray-900 mb-2 mt-4">Recent Timesheets</h3>
        {timesheets.length === 0 ? (
          <div className="border border-gray-200 rounded-2xl p-6 text-center mb-4">
            <p className="text-3xl mb-2">📝</p>
            <p className="text-sm font-semibold text-gray-700">No timesheets yet</p>
            <p className="text-xs text-gray-400 mt-1">Completed shifts will show here.</p>
          </div>
        ) : (
          <div className="space-y-2 mb-4">
            {timesheets.slice(0, 5).map(t => (
              <div key={t.id} className="flex items-center gap-3 bg-white border border-gray-100 rounded-xl p-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${t.status === 'completed' ? 'bg-green-50' : t.status === 'clocked_in' ? 'bg-purple-50' : 'bg-gray-50'}`}>
                  {t.status === 'completed' ? <Check className="w-5 h-5 text-[#159447]" /> : t.status === 'clocked_in' ? <Play className="w-5 h-5 text-[#2E1A47]" /> : <Clock className="w-5 h-5 text-gray-400" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-gray-900 truncate">{t.facility_name}</p>
                  <p className="text-xs text-gray-500">{t.position} · {t.shift_date || ''}</p>
                </div>
                <div className="text-right">
                  {t.status === 'completed' ? (
                    <>
                      <p className="text-sm font-bold text-[#159447]">${(t.net_pay || 0).toFixed(0)}</p>
                      <p className="text-[10px] text-gray-400">{(t.hours_worked || 0).toFixed(1)}h</p>
                    </>
                  ) : (
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${t.status === 'clocked_in' ? 'bg-purple-100 text-[#2E1A47]' : 'bg-gray-100 text-gray-500'}`}>
                      {t.status || 'scheduled'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ icon, label, value, color, bg }) {
  return (
    <div className={`${bg} rounded-xl p-3 text-center`}>
      <div className="text-lg">{icon}</div>
      <p className={`text-base font-bold ${color} mt-0.5`}>{value}</p>
      <p className="text-[9px] text-gray-500">{label}</p>
    </div>
  );
}