import React, { useState, useEffect, useMemo } from 'react';
import { api } from '@/api/apiClient';
import { useToast } from '@/components/ui/use-toast';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import { Loader2, Search, Star, Flag, EyeOff, Eye, Trash2, Star as StarIcon } from 'lucide-react';

const STATUS_STYLE = {
  published: 'bg-green-100 text-green-700',
  flagged: 'bg-amber-100 text-amber-700',
  hidden: 'bg-gray-200 text-gray-600',
};
const ROLE_LABEL = { caregiver: 'Caregiver', facility: 'Facility' };

function Stars({ value }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(n => (
        <StarIcon key={n} className={`w-3.5 h-3.5 ${n <= value ? 'fill-[#29B6F6] text-[#29B6F6]' : 'fill-gray-200 text-gray-200'}`} />
      ))}
    </span>
  );
}

export default function AdminReviews() {
  const { toast } = useToast();
  const [rows, setRows] = useState(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(null);

  useEffect(() => { load(); }, []);
  async function load() {
    try { setRows(await api.entities.Review.filter({}, '-created_date', 200)); }
    catch { setRows([]); }
  }

  const filtered = useMemo(() => {
    if (!rows) return [];
    const q = query.toLowerCase();
    return rows.filter(r => {
      if (filter === 'flagged' && r.status !== 'flagged') return false;
      if (filter === 'hidden' && r.status !== 'hidden') return false;
      if (filter === 'published' && r.status !== 'published') return false;
      if (filter === 'low' && (r.rating || 0) > 2) return false;
      if (!q) return true;
      return [r.reviewer_name, r.target_name, r.title, r.body].some(v => (v || '').toLowerCase().includes(q));
    });
  }, [rows, query, filter]);

  const stats = useMemo(() => {
    if (!rows) return { total: 0, avg: 0, flagged: 0 };
    const avg = rows.length ? (rows.reduce((s, r) => s + (r.rating || 0), 0) / rows.length) : 0;
    return {
      total: rows.length,
      avg: avg.toFixed(1),
      flagged: rows.filter(r => r.status === 'flagged').length,
      hidden: rows.filter(r => r.status === 'hidden').length,
    };
  }, [rows]);

  async function act(id, kind) {
    setBusy(id);
    try {
      if (kind === 'delete') {
        await api.entities.Review.delete(id);
        setRows(p => p.filter(r => r.id !== id));
        toast({ title: 'Review deleted' });
      } else {
        let status = kind === 'flag' ? 'flagged' : kind === 'hide' ? 'hidden' : 'published';
        const updated = await api.entities.Review.update(id, { status });
        setRows(p => p.map(r => r.id === id ? updated : r));
        toast({ title: kind === 'flag' ? 'Review flagged' : kind === 'hide' ? 'Review hidden' : 'Review published' });
      }
    } catch (e) {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' });
    } finally { setBusy(null); }
  }

  return (
    <div>
      <AdminPageHeader title="Reviews & Ratings" subtitle={`${stats.total} reviews · ${stats.avg} avg rating · ${stats.flagged} flagged`} />

      <div className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search reviewer, target, or text..."
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto zey-no-scrollbar">
            {[['all', 'All'], ['published', 'Published'], ['flagged', 'Flagged'], ['hidden', 'Hidden'], ['low', '1-2 stars']].map(([k, label]) => (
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
              <Star className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No reviews found</p>
            </div>
          ) : filtered.map(r => (
            <div key={r.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#6366f1] to-[#0288D1] flex items-center justify-center shrink-0 text-white text-sm font-bold">
                  {(r.reviewer_name || '?')[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <p className="text-sm font-semibold text-gray-900">{r.reviewer_name}</p>
                    <span className="text-[10px] text-gray-400">→</span>
                    <p className="text-sm text-gray-700">{r.target_name}</p>
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-100 text-gray-500">{ROLE_LABEL[r.target_role] || r.target_role}</span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${STATUS_STYLE[r.status] || 'bg-gray-100 text-gray-500'}`}>{r.status}</span>
                  </div>
                  <div className="flex items-center gap-2 mb-1">
                    <Stars value={r.rating || 0} />
                    {r.title && <p className="text-sm font-medium text-gray-800">{r.title}</p>}
                  </div>
                  {r.body && <p className="text-xs text-gray-600 leading-relaxed">{r.body}</p>}
                  {r.shift_position && <p className="text-[11px] text-gray-400 mt-1">Shift: {r.shift_position}</p>}
                  <p className="text-[11px] text-gray-400 mt-0.5">{r.created_date ? new Date(r.created_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''}</p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  {r.status !== 'flagged' && (
                    <button onClick={() => act(r.id, 'flag')} disabled={busy === r.id} title="Flag"
                      className="w-8 h-8 rounded-lg hover:bg-amber-50 flex items-center justify-center disabled:opacity-50">
                      <Flag className="w-4 h-4 text-amber-600" />
                    </button>
                  )}
                  {r.status === 'hidden' ? (
                    <button onClick={() => act(r.id, 'publish')} disabled={busy === r.id} title="Publish"
                      className="w-8 h-8 rounded-lg hover:bg-green-50 flex items-center justify-center disabled:opacity-50">
                      <Eye className="w-4 h-4 text-green-600" />
                    </button>
                  ) : (
                    <button onClick={() => act(r.id, 'hide')} disabled={busy === r.id} title="Hide"
                      className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center disabled:opacity-50">
                      <EyeOff className="w-4 h-4 text-gray-500" />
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