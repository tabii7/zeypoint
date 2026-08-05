import React, { useState, useEffect, useMemo } from 'react';
import { api } from '@/api/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { Search, Loader2, Ban } from 'lucide-react';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';

const STATUSES = ['all', 'published', 'partially_filled', 'filled', 'in_progress', 'completed', 'cancelled'];

export default function AdminShifts() {
  const { toast } = useToast();
  const [rows, setRows] = useState(null);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(null);

  useEffect(() => { load(); }, []);
  async function load() {
    try { setRows(await api.entities.Shift.list('-date', 500)); }
    catch { setRows([]); }
  }

  const filtered = useMemo(() => {
    if (!rows) return [];
    return rows.filter(r => {
      const mf = filter === 'all' || r.status === filter;
      const hay = `${r.facility_name || ''} ${r.position || ''} ${r.city || ''} ${r.state || ''}`.toLowerCase();
      return mf && (!q || hay.includes(q.toLowerCase()));
    });
  }, [rows, filter, q]);

  async function cancel(id) {
    setBusy(id);
    try {
      await api.entities.Shift.update(id, { status: 'cancelled' });
      setRows(p => p.map(r => r.id === id ? { ...r, status: 'cancelled' } : r));
      toast({ title: 'Shift cancelled' });
    } catch (e) {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' });
    } finally { setBusy(null); }
  }

  return (
    <div>
      <AdminPageHeader title="Shifts" subtitle="Monitor and manage all platform shifts" />
      <div className="p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {STATUSES.map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-full capitalize ${filter === s ? 'bg-[#6366f1] text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
              {s.replace('_', ' ')}
            </button>
          ))}
          <div className="relative ml-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search facility, role, city..."
              className="pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none w-64" />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400">
                <th className="text-left py-3 px-4 font-semibold">Date</th>
                <th className="text-left py-3 px-4 font-semibold">Facility</th>
                <th className="text-left py-3 px-4 font-semibold">Position</th>
                <th className="text-left py-3 px-4 font-semibold">Location</th>
                <th className="text-left py-3 px-4 font-semibold">Time</th>
                <th className="text-left py-3 px-4 font-semibold">Rate</th>
                <th className="text-left py-3 px-4 font-semibold">Filled</th>
                <th className="text-left py-3 px-4 font-semibold">Status</th>
                <th className="text-right py-3 px-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!rows ? (
                <tr><td colSpan={9} className="text-center py-10 text-gray-400"><Loader2 className="w-5 h-5 animate-spin inline" /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-10 text-gray-400">No shifts found</td></tr>
              ) : filtered.map(r => (
                <tr key={r.id} className="border-b border-gray-50 last:border-0">
                  <td className="py-3 px-4 text-gray-700">{r.date || '—'}</td>
                  <td className="py-3 px-4 text-gray-900 font-medium truncate max-w-[160px]">{r.facility_name}</td>
                  <td className="py-3 px-4 text-gray-600">{r.position || '—'}</td>
                  <td className="py-3 px-4 text-gray-600">{[r.city, r.state].filter(Boolean).join(', ') || '—'}</td>
                  <td className="py-3 px-4 text-gray-600">{r.start_time}–{r.end_time}</td>
                  <td className="py-3 px-4 text-gray-700">${r.hourly_rate}/hr</td>
                  <td className="py-3 px-4 text-gray-600">{r.filled}/{r.openings}</td>
                  <td className="py-3 px-4"><StatusPill status={r.status} /></td>
                  <td className="py-3 px-4 text-right">
                    {r.status !== 'cancelled' && r.status !== 'completed' && (
                      <button onClick={() => cancel(r.id)} disabled={busy === r.id}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg disabled:opacity-50">
                        <Ban className="w-3.5 h-3.5" /> Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatusPill({ status }) {
  const map = {
    published: 'bg-amber-100 text-amber-700',
    partially_filled: 'bg-amber-100 text-amber-700',
    filled: 'bg-indigo-100 text-indigo-700',
    in_progress: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
    draft: 'bg-gray-100 text-gray-600',
  };
  return <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${map[status] || map.draft}`}>{(status || '').replace('_', ' ')}</span>;
}