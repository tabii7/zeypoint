import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

export default function ShiftCalendarMonthly() {
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cursor, setCursor] = useState(new Date());
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    Promise.all([
      api.entities.ShiftApplication.filter({}, '-shift_date', 200).catch(() => []),
      api.entities.Shift.filter({ status: { $in: ['published', 'partially_filled'] } }, 'date', 200).catch(() => []),
    ]).then(([a, s]) => {
      setApps(a || []);
      setShifts(s || []);
    }).finally(() => setLoading(false));
  }, []);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startWeekday = firstDay.getDay();
  const today = new Date(); today.setHours(0, 0, 0, 0);

  const cells = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  function eventsFor(date) {
    const iso = date.toISOString().slice(0, 10);
    const booked = apps.filter(a => a.shift_date === iso && a.application_status === 'assigned');
    const pending = apps.filter(a => a.shift_date === iso && ['applied', 'shortlisted'].includes(a.application_status));
    const available = shifts.filter(s => s.date === iso);
    return { booked, pending, available };
  }

  return (
    <div className="bg-white min-h-screen pb-24">
      <div className="bg-[#0288D1] px-4 pt-4 pb-4">
        <div className="flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><ArrowLeft className="w-5 h-5 text-white" /></button>
          <ZeypointLogo to="/app" size={26} />
          <div className="w-9" />
        </div>
      </div>

      <div className="px-4 pt-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Shift Calendar</h1>
        <p className="text-sm text-gray-500 mb-4">Monthly view of your booked, pending, and available shifts.</p>

        <div className="flex items-center gap-3 mb-4 text-xs">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-[#2E1A47]" /> Booked</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-[#29B6F6]" /> Pending</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-400" /> Available</span>
        </div>

        <div className="flex items-center justify-between mb-3">
          <button onClick={() => setCursor(new Date(year, month - 1, 1))} className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"><ChevronLeft className="w-5 h-5 text-gray-600" /></button>
          <p className="font-bold text-gray-900">{cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
          <button onClick={() => setCursor(new Date(year, month + 1, 1))} className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"><ChevronRight className="w-5 h-5 text-gray-600" /></button>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-1">
          {['S','M','T','W','T','F','S'].map((d, i) => <div key={i} className="text-center text-[10px] font-bold text-gray-400 py-1">{d}</div>)}
        </div>

        {loading ? (
          <div className="h-64 flex items-center justify-center text-sm text-gray-400">Loading calendar...</div>
        ) : (
          <div className="grid grid-cols-7 gap-1">
            {cells.map((date, i) => {
              if (!date) return <div key={i} />;
              const ev = eventsFor(date);
              const isToday = date.getTime() === today.getTime();
              const hasBooked = ev.booked.length > 0;
              const hasPending = ev.pending.length > 0;
              const hasAvailable = ev.available.length > 0;
              const total = ev.booked.length + ev.pending.length + ev.available.length;
              return (
                <button key={i} onClick={() => setSelected({ date, ...ev })}
                  className={`aspect-square rounded-lg flex flex-col items-center justify-center relative border ${isToday ? 'border-[#0288D1] bg-blue-50' : 'border-gray-100'} ${total > 0 ? 'hover:border-purple-300' : ''}`}>
                  <span className={`text-xs font-semibold ${isToday ? 'text-[#0288D1]' : 'text-gray-700'}`}>{date.getDate()}</span>
                  <div className="flex gap-0.5 mt-0.5">
                    {hasBooked && <span className="w-1.5 h-1.5 rounded-full bg-[#2E1A47]" />}
                    {hasPending && <span className="w-1.5 h-1.5 rounded-full bg-[#29B6F6]" />}
                    {hasAvailable && <span className="w-1.5 h-1.5 rounded-full bg-green-400" />}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {selected && (
          <div className="mt-4 border border-gray-200 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="font-bold text-gray-900">{selected.date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
              <button onClick={() => setSelected(null)} className="text-xs text-gray-400">Close</button>
            </div>
            {selected.booked.length + selected.pending.length + selected.available.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-2">No shifts on this day.</p>
            ) : (
              <div className="space-y-2">
                {[...selected.booked.map(e => ({ ...e, kind: 'Booked' })),
                  ...selected.pending.map(e => ({ ...e, kind: 'Pending' })),
                  ...selected.available.map(e => ({ ...e, kind: 'Available' }))].map((e, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-2 rounded-xl border border-gray-100">
                    <span className={`w-2 h-2 rounded-full ${e.kind === 'Booked' ? 'bg-[#2E1A47]' : e.kind === 'Pending' ? 'bg-[#29B6F6]' : 'bg-green-400'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{e.position || 'Shift'} · {e.facility_name || ''}</p>
                      <p className="text-xs text-gray-400">{e.start_time || ''} - {e.end_time || ''}</p>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${e.kind === 'Booked' ? 'bg-purple-100 text-[#2E1A47]' : e.kind === 'Pending' ? 'bg-amber-100 text-[#29B6F6]' : 'bg-green-100 text-[#159447]'}`}>{e.kind}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}