import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { ArrowLeft, Calendar, Clock, Plus } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

export default function ShiftCalendar() {
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [timeOff, setTimeOff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTimeOff, setShowTimeOff] = useState(false);
  const [newTimeOff, setNewTimeOff] = useState({ date: '', reason: '' });

  useEffect(() => {
    api.entities.ShiftApplication.filter({ application_status: 'assigned' }, '-shift_date', 50)
      .then(setApps)
      .catch(() => setApps([]))
      .finally(() => setLoading(false));
  }, []);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const upcoming = apps.filter(a => a.shift_date && new Date(a.shift_date + 'T00:00:00') >= today)
    .sort((a, b) => new Date(a.shift_date) - new Date(b.shift_date));
  const past = apps.filter(a => a.shift_date && new Date(a.shift_date + 'T00:00:00') < today)
    .sort((a, b) => new Date(b.shift_date) - new Date(a.shift_date));

  function addTimeOff() {
    if (!newTimeOff.date) return;
    setTimeOff([{ id: Date.now(), ...newTimeOff, status: 'pending' }, ...timeOff]);
    setNewTimeOff({ date: '', reason: '' });
    setShowTimeOff(false);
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
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Calendar</h1>
            <p className="text-sm text-gray-500">Your schedule and time-off requests.</p>
          </div>
          <button onClick={() => setShowTimeOff(!showTimeOff)} className="flex items-center gap-1 px-3 py-2 rounded-lg bg-[#2E1A47] text-white text-xs font-bold"><Plus className="w-3.5 h-3.5" /> Time Off</button>
        </div>

        {showTimeOff && (
          <div className="border border-gray-200 rounded-2xl p-4 mb-4 space-y-3">
            <div>
              <label className="text-xs font-bold text-[#2E1A47] mb-1.5 block">Date</label>
              <input type="date" value={newTimeOff.date} onChange={e => setNewTimeOff({ ...newTimeOff, date: e.target.value })} className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-100 focus:outline-none" />
            </div>
            <div>
              <label className="text-xs font-bold text-[#2E1A47] mb-1.5 block">Reason</label>
              <input value={newTimeOff.reason} onChange={e => setNewTimeOff({ ...newTimeOff, reason: e.target.value })} placeholder="Vacation, appointment, etc." className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-100 focus:outline-none" />
            </div>
            <button onClick={addTimeOff} className="w-full py-2.5 bg-[#0288D1] text-white text-sm font-bold rounded-xl">Submit Request</button>
          </div>
        )}

        {timeOff.length > 0 && (
          <div className="mb-4">
            <h3 className="font-bold text-gray-900 mb-2 text-sm">Time-Off Requests</h3>
            <div className="space-y-2">
              {timeOff.map(t => (
                <div key={t.id} className="flex items-center gap-3 border border-gray-100 rounded-xl p-3">
                  <div className="w-9 h-9 rounded-lg bg-purple-50 flex items-center justify-center"><Calendar className="w-4 h-4 text-[#2E1A47]" /></div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-900">{new Date(t.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                    <p className="text-xs text-gray-400">{t.reason || 'Time off'}</p>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-amber-100 text-[#29B6F6]">{t.status}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <h3 className="font-bold text-gray-900 mb-2 text-sm">Upcoming Shifts</h3>
        {loading ? (
          <div className="space-y-2">{[1,2].map(i => <div key={i} className="h-16 bg-gray-100 rounded-2xl animate-pulse" />)}</div>
        ) : upcoming.length === 0 ? (
          <div className="border border-gray-200 rounded-2xl p-6 text-center mb-4">
            <p className="text-3xl mb-2">📅</p>
            <p className="text-sm font-semibold text-gray-700">No upcoming shifts</p>
            <p className="text-xs text-gray-400 mt-1">Find shifts to fill your calendar.</p>
          </div>
        ) : (
          <div className="space-y-2 mb-4">
            {upcoming.map(a => <ShiftRow key={a.id} app={a} onClick={() => navigate(`/app/messages/${a.id}`)} />)}
          </div>
        )}

        {past.length > 0 && (
          <>
            <h3 className="font-bold text-gray-900 mb-2 text-sm">Past Shifts</h3>
            <div className="space-y-2">
              {past.slice(0, 10).map(a => <ShiftRow key={a.id} app={a} past onClick={() => navigate(`/app/messages/${a.id}`)} />)}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ShiftRow({ app, past, onClick }) {
  const d = app.shift_date ? new Date(app.shift_date + 'T00:00:00') : null;
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 border border-gray-100 rounded-2xl p-3 text-left hover:border-purple-200">
      <div className={`w-12 h-14 rounded-xl flex flex-col items-center justify-center ${past ? 'bg-gray-100' : 'bg-[#2E1A47]'}`}>
        <span className={`text-[9px] font-bold ${past ? 'text-gray-400' : 'text-white/70'}`}>{d ? d.toLocaleDateString('en-US', { month: 'short' }) : ''}</span>
        <span className={`text-lg font-bold ${past ? 'text-gray-500' : 'text-white'}`}>{d ? d.getDate() : ''}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 truncate">{app.position || 'Shift'} · {app.facility_name || ''}</p>
        <p className="text-xs text-gray-400 flex items-center gap-2"><Clock className="w-3 h-3" /> {d ? d.toLocaleDateString('en-US', { weekday: 'short' }) : ''}</p>
      </div>
      <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${past ? 'bg-gray-100 text-gray-500' : 'bg-green-100 text-[#159447]'}`}>{past ? 'Done' : 'Booked'}</span>
    </button>
  );
}