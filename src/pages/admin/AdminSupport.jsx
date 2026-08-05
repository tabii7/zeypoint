import React, { useState, useEffect, useMemo } from 'react';
import { api } from '@/api/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, CheckCircle2, Trash2, LifeBuoy } from 'lucide-react';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';

export default function AdminSupport() {
  const { toast } = useToast();
  const [rows, setRows] = useState(null);
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(null);

  useEffect(() => { load(); }, []);
  async function load() {
    try { setRows(await api.entities.Notification.filter({ type: 'support_request' }, '-created_date', 200)); }
    catch { setRows([]); }
  }

  const filtered = useMemo(() => {
    if (!rows) return [];
    if (filter === 'open') return rows.filter(r => !r.read);
    if (filter === 'resolved') return rows.filter(r => r.read);
    return rows;
  }, [rows, filter]);

  const openCount = rows ? rows.filter(r => !r.read).length : 0;

  async function resolve(id) {
    setBusy(id);
    try {
      await api.entities.Notification.update(id, { read: true });
      setRows(p => p.map(r => r.id === id ? { ...r, read: true } : r));
      toast({ title: 'Ticket resolved' });
    } catch (e) {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' });
    } finally { setBusy(null); }
  }
  async function remove(id) {
    setBusy(id);
    try {
      await api.entities.Notification.delete(id);
      setRows(p => p.filter(r => r.id !== id));
      toast({ title: 'Ticket deleted' });
    } catch (e) {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' });
    } finally { setBusy(null); }
  }

  return (
    <div>
      <AdminPageHeader title="Support Tickets" subtitle={`${openCount} open tickets`} />
      <div className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          {['all', 'open', 'resolved'].map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-full capitalize ${filter === s ? 'bg-[#6366f1] text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
              {s}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {!rows ? (
            <div className="text-center py-10 text-gray-400"><Loader2 className="w-5 h-5 animate-spin inline" /></div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 p-10 text-center">
              <LifeBuoy className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No support tickets</p>
            </div>
          ) : filtered.map(r => (
            <div key={r.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${r.read ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                      {r.read ? 'Resolved' : 'Open'}
                    </span>
                    <span className="text-xs text-gray-400">
                      {r.created_date ? new Date(r.created_date).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-gray-900">{r.title || 'Support request'}</p>
                  <p className="text-sm text-gray-600 mt-1 whitespace-pre-line">{r.body}</p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  {!r.read && (
                    <button onClick={() => resolve(r.id)} disabled={busy === r.id} title="Resolve"
                      className="w-8 h-8 rounded-lg hover:bg-green-50 flex items-center justify-center disabled:opacity-50">
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                    </button>
                  )}
                  <button onClick={() => remove(r.id)} disabled={busy === r.id} title="Delete"
                    className="w-8 h-8 rounded-lg hover:bg-red-50 flex items-center justify-center disabled:opacity-50">
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}