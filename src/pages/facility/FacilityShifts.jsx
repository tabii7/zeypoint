import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { Link } from 'react-router-dom';
import { CalendarPlus, Search, MapPin, Clock, DollarSign, Users, Pencil, Check, X, Loader2 } from 'lucide-react';
import { StatusBadge, ShiftTypeChip } from '@/components/zeypoint/UiKit';
import { useToast } from '@/components/ui/use-toast';

export default function FacilityShifts() {
  const { toast } = useToast();
  const [facility, setFacility] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ hourly_rate: 0, bonus: 0 });
  const [savingRate, setSavingRate] = useState(false);

  const calcDuration = (s) => {
    if (!s?.start_time || !s?.end_time) return s?.duration_hours || 0;
    const [sh, sm] = s.start_time.split(':').map(Number);
    let [eh, em] = s.end_time.split(':').map(Number);
    let mins = (eh * 60 + em) - (sh * 60 + sm);
    if (mins <= 0) mins += 24 * 60;
    return (mins - (s.break_minutes || 0)) / 60;
  };

  function startEdit(shift) {
    setEditingId(shift.id);
    setEditForm({ hourly_rate: shift.hourly_rate || 0, bonus: shift.bonus || 0 });
  }

  async function saveRate(shift) {
    setSavingRate(true);
    try {
      const duration = calcDuration(shift);
      const workerEst = duration * editForm.hourly_rate + (editForm.bonus || 0);
      const updated = await api.entities.Shift.update(shift.id, {
        hourly_rate: Number(editForm.hourly_rate),
        bonus: Number(editForm.bonus) || 0,
        worker_estimated_pay: workerEst,
      });
      setShifts(prev => prev.map(s => s.id === shift.id ? { ...s, ...updated } : s));
      setEditingId(null);
      toast({ title: 'Rate updated', description: 'Compensation has been updated for this shift.' });
    } catch (e) {
      toast({ title: 'Could not update rate', description: e.message, variant: 'destructive' });
    } finally {
      setSavingRate(false);
    }
  }

  useEffect(() => {
    (async () => {
      try {
        const me = await api.auth.me();
        const facs = await api.entities.Facility.filter({ created_by_id: me.id });
        const myFacility = facs[0] || null;
        setFacility(myFacility);
        if (myFacility) {
          const myShifts = await api.entities.Shift.filter({ facility_id: myFacility.id }, '-date');
          setShifts(myShifts);
        }
      } catch (e) {
        setShifts([
          { id: 'd1', position: 'CNA', date: '2026-07-22', start_time: '07:00', end_time: '15:00', hourly_rate: 28, openings: 2, filled: 1, status: 'partially_filled', shift_type: 'Day', city: 'Portland' },
          { id: 'd2', position: 'LPN', date: '2026-07-23', start_time: '15:00', end_time: '23:00', hourly_rate: 35, openings: 1, filled: 0, status: 'published', shift_type: 'Evening', city: 'Portland' },
        ]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = shifts.filter(s => {
    if (filter !== 'all' && s.status !== filter) return false;
    if (query && !(`${s.position} ${s.facility_name}`.toLowerCase().includes(query.toLowerCase()))) return false;
    return true;
  });

  const tabs = [
    { key: 'all', label: 'All' },
    { key: 'published', label: 'Open' },
    { key: 'partially_filled', label: 'Partially Filled' },
    { key: 'filled', label: 'Filled' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172033]">My Shifts</h1>
          <p className="text-sm text-[#667085]">{facility ? facility.display_name || facility.organization_name : ''}</p>
        </div>
        <Link to="/facility/post" className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0288D1] hover:bg-[#4FC3F7] text-white rounded-lg font-semibold text-sm">
          <CalendarPlus className="w-4 h-4" /> Post Shift
        </Link>
      </div>

      {/* Search + filter */}
      <div className="flex gap-3 mb-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search shifts…"
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#E6E8EF] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2E1A47]/20"
          />
        </div>
      </div>

      <div className="flex gap-2 mb-5 overflow-x-auto zey-no-scrollbar pb-1">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
              filter === t.key ? 'bg-[#2E1A47] text-white' : 'bg-white text-[#667085] border border-[#E6E8EF]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-[#667085]">Loading shifts…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-full bg-[#F7F5FB] flex items-center justify-center mx-auto mb-4">
            <CalendarPlus className="w-7 h-7 text-[#2E1A47]" />
          </div>
          <p className="font-semibold text-[#172033]">No shifts here yet</p>
          <p className="text-sm text-[#667085] mt-1 mb-4">Post your first shift to start receiving applications.</p>
          <Link to="/facility/post" className="inline-flex items-center gap-2 px-4 py-2 bg-[#0288D1] text-white rounded-lg font-semibold text-sm"><CalendarPlus className="w-4 h-4" /> Post a Shift</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(shift => (
            <div key={shift.id} className="bg-white rounded-2xl border border-[#E6E8EF] p-4 hover:border-[#2E1A47]/30 transition-colors">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <ShiftTypeChip type={shift.shift_type} />
                    <span className="font-bold text-[#172033]">{shift.position}</span>
                    {shift.department && <span className="text-sm text-[#667085]">· {shift.department}</span>}
                  </div>
                  <p className="text-sm text-[#667085]">{shift.facility_name || facility?.display_name}</p>
                </div>
                <StatusBadge status={shift.status} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div className="flex items-center gap-1.5 text-[#667085]"><CalendarPlus className="w-4 h-4 text-[#2E1A47]" /> {shift.date}</div>
                <div className="flex items-center gap-1.5 text-[#667085]"><Clock className="w-4 h-4 text-[#2E1A47]" /> {shift.start_time}–{shift.end_time}</div>
                <div className="flex items-center gap-1.5 text-[#667085]"><DollarSign className="w-4 h-4 text-[#159447]" /> {shift.hourly_rate}/hr</div>
                <div className="flex items-center gap-1.5 text-[#667085]"><Users className="w-4 h-4 text-[#2E1A47]" /> {shift.filled || 0}/{shift.openings || 1} filled</div>
              </div>

              {/* Adjust rate */}
              {['published', 'partially_filled', 'draft'].includes(shift.status) && editingId !== shift.id && (
                <div className="mt-3 flex justify-end">
                  <button onClick={() => startEdit(shift)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E1A47] hover:text-[#5A2AA8]">
                    <Pencil className="w-3.5 h-3.5" /> Adjust Rate
                  </button>
                </div>
              )}

              {editingId === shift.id && (
                <div className="mt-3 pt-3 border-t border-[#E6E8EF]">
                  <div className="flex flex-wrap items-end gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#667085] mb-1">Hourly rate ($)</label>
                      <input type="number" min="0" value={editForm.hourly_rate} onChange={e => setEditForm(f => ({ ...f, hourly_rate: e.target.value }))} className="w-32 px-3 py-2 rounded-lg border border-[#E6E8EF] text-sm focus:outline-none focus:ring-2 focus:ring-[#2E1A47]/20" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#667085] mb-1">Bonus ($)</label>
                      <input type="number" min="0" value={editForm.bonus} onChange={e => setEditForm(f => ({ ...f, bonus: e.target.value }))} className="w-32 px-3 py-2 rounded-lg border border-[#E6E8EF] text-sm focus:outline-none focus:ring-2 focus:ring-[#2E1A47]/20" />
                    </div>
                    <div className="text-sm text-[#667085]">
                      Per worker est: <span className="font-semibold text-[#159447]">${((calcDuration(shift)) * (Number(editForm.hourly_rate) || 0) + (Number(editForm.bonus) || 0)).toFixed(0)}</span>
                    </div>
                    <div className="flex items-center gap-2 ml-auto">
                      <button onClick={() => setEditingId(null)} disabled={savingRate} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#E6E8EF] text-[#667085] text-xs font-semibold"><X className="w-3.5 h-3.5" /> Cancel</button>
                      <button onClick={() => saveRate(shift)} disabled={savingRate} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#2E1A47] text-white text-xs font-semibold disabled:opacity-50">
                        {savingRate ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving…</> : <><Check className="w-3.5 h-3.5" /> Save Rate</>}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}