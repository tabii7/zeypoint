import React, { useState, useEffect, useMemo } from 'react';
import { api } from '@/api/apiClient';
import { useToast } from '@/components/ui/use-toast';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import { Loader2, Search, FileText, CheckCircle2, XCircle, Trash2, Flag, ExternalLink, ShieldAlert } from 'lucide-react';

const STATUS_STYLE = {
  verified: 'bg-green-100 text-green-700',
  pending: 'bg-amber-100 text-amber-700',
  expiring: 'bg-blue-100 text-blue-700',
  rejected: 'bg-red-100 text-red-700',
};
const VERDICT_STYLE = {
  genuine: 'bg-green-50 text-green-700',
  suspicious: 'bg-amber-50 text-amber-700',
  fake: 'bg-red-50 text-red-700',
  not_scanned: 'bg-gray-100 text-gray-500',
};

export default function AdminDocuments() {
  const { toast } = useToast();
  const [rows, setRows] = useState(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(null);

  useEffect(() => { load(); }, []);
  async function load() {
    try { setRows(await api.entities.CaregiverDocument.filter({}, '-created_date', 200)); }
    catch { setRows([]); }
  }

  const filtered = useMemo(() => {
    if (!rows) return [];
    const q = query.toLowerCase();
    return rows.filter(r => {
      if (filter === 'pending' && r.status !== 'pending') return false;
      if (filter === 'verified' && r.status !== 'verified') return false;
      if (filter === 'rejected' && r.status !== 'rejected') return false;
      if (filter === 'flagged' && !['suspicious', 'fake'].includes(r.scan_verdict)) return false;
      if (!q) return true;
      return [r.name, r.category, r.notes].some(v => (v || '').toLowerCase().includes(q));
    });
  }, [rows, query, filter]);

  const stats = useMemo(() => {
    if (!rows) return { total: 0, pending: 0, flagged: 0 };
    return {
      total: rows.length,
      pending: rows.filter(r => r.status === 'pending').length,
      verified: rows.filter(r => r.status === 'verified').length,
      flagged: rows.filter(r => ['suspicious', 'fake'].includes(r.scan_verdict)).length,
    };
  }, [rows]);

  async function act(id, kind) {
    setBusy(id);
    try {
      let patch;
      if (kind === 'approve') patch = { status: 'verified', verified_by: 'admin', verified_at: new Date().toISOString() };
      else if (kind === 'reject') patch = { status: 'rejected', verified_by: 'admin', verified_at: new Date().toISOString() };
      if (kind === 'delete') {
        await api.entities.CaregiverDocument.delete(id);
        setRows(p => p.filter(r => r.id !== id));
        toast({ title: 'Document deleted' });
      } else {
        const updated = await api.entities.CaregiverDocument.update(id, patch);
        setRows(p => p.map(r => r.id === id ? updated : r));
        toast({ title: kind === 'approve' ? 'Document approved' : 'Document rejected' });
      }
    } catch (e) {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' });
    } finally { setBusy(null); }
  }

  return (
    <div>
      <AdminPageHeader title="Documents" subtitle={`${stats.total} documents · ${stats.pending} pending · ${stats.flagged} flagged`} />

      <div className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search by name, category, or notes..."
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto zey-no-scrollbar">
            {[['all', 'All'], ['pending', 'Pending'], ['verified', 'Verified'], ['rejected', 'Rejected'], ['flagged', 'Flagged']].map(([k, label]) => (
              <button key={k} onClick={() => setFilter(k)}
                className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full ${filter === k ? 'bg-[#6366f1] text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {!rows ? (
            <div className="text-center py-10 text-gray-400"><Loader2 className="w-5 h-5 animate-spin inline" /></div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 p-10 text-center">
              <FileText className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No documents found</p>
            </div>
          ) : filtered.map(r => (
            <div key={r.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-[#2E1A47]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <p className="text-sm font-semibold text-gray-900 truncate">{r.name}</p>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${STATUS_STYLE[r.status] || 'bg-gray-100 text-gray-500'}`}>{r.status}</span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${VERDICT_STYLE[r.scan_verdict] || 'bg-gray-100 text-gray-500'}`}>{r.scan_verdict || 'not_scanned'}{r.scan_confidence ? ` · ${Math.round(r.scan_confidence)}%` : ''}</span>
                  </div>
                  <p className="text-xs text-gray-500">{r.category}{r.expires ? ` · expires ${new Date(r.expires + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : ''}</p>
                  {r.scan_notes && <p className="text-xs text-gray-500 mt-1 line-clamp-2">{r.scan_notes}</p>}
                  {r.file_url && <a href={r.file_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-[#6366f1] hover:underline mt-1"><ExternalLink className="w-3 h-3" /> View file</a>}
                </div>
                <div className="flex shrink-0 gap-1.5">
                  {r.status !== 'verified' && (
                    <button onClick={() => act(r.id, 'approve')} disabled={busy === r.id} title="Approve"
                      className="w-8 h-8 rounded-lg hover:bg-green-50 flex items-center justify-center disabled:opacity-50">
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                    </button>
                  )}
                  {r.status !== 'rejected' && (
                    <button onClick={() => act(r.id, 'reject')} disabled={busy === r.id} title="Reject"
                      className="w-8 h-8 rounded-lg hover:bg-red-50 flex items-center justify-center disabled:opacity-50">
                      <XCircle className="w-4 h-4 text-red-500" />
                    </button>
                  )}
                  <button onClick={() => act(r.id, 'delete')} disabled={busy === r.id} title="Delete"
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