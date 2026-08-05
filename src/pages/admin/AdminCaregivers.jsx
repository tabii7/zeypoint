import React, { useState, useEffect, useMemo } from 'react';
import { api } from '@/api/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { Search, Loader2, CheckCircle2, XCircle, Power } from 'lucide-react';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';

const STATUSES = ['all', 'pending', 'under_review', 'verified', 'rejected', 'inactive'];

export default function AdminCaregivers() {
  const { toast } = useToast();
  const [rows, setRows] = useState(null);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(null);

  useEffect(() => { load(); }, []);
  async function load() {
    try { setRows(await api.entities.CaregiverProfile.list('-created_date', 500)); }
    catch { setRows([]); }
  }

  const filtered = useMemo(() => {
    if (!rows) return [];
    return rows.filter(r => {
      const matchesFilter = filter === 'all' ? true : filter === 'inactive' ? !r.active : r.verification_status === filter;
      const hay = `${r.first_name || ''} ${r.last_name || ''} ${r.profession || ''} ${r.state || ''}`.toLowerCase();
      return matchesFilter && (!q || hay.includes(q.toLowerCase()));
    });
  }, [rows, filter, q]);

  async function update(id, patch, msg) {
    setBusy(id);
    try {
      await api.entities.CaregiverProfile.update(id, patch);
      setRows(prev => prev.map(r => r.id === id ? { ...r, ...patch } : r));
    } catch (e) {
      toast({ title: 'Update failed', description: e.message, variant: 'destructive' });
    } finally { setBusy(null); }
  }

  return (
    <div>
      <AdminPageHeader title="Caregivers" subtitle="Manage caregiver profiles and verification" />
      <div className="p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {STATUSES.map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-full ${filter === s ? 'bg-[#6366f1] text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
              {s === 'all' ? 'All' : s.replace('_', ' ')}
            </button>
          ))}
          <div className="relative ml-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, role, state..."
              className="pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none w-64" />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400">
                <th className="text-left py-3 px-4 font-semibold">Caregiver</th>
                <th className="text-left py-3 px-4 font-semibold">Profession</th>
                <th className="text-left py-3 px-4 font-semibold">Location</th>
                <th className="text-left py-3 px-4 font-semibold">Verification</th>
                <th className="text-left py-3 px-4 font-semibold">Rating</th>
                <th className="text-left py-3 px-4 font-semibold">Shifts</th>
                <th className="text-right py-3 px-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!rows ? (
                <tr><td colSpan={7} className="text-center py-10 text-gray-400"><Loader2 className="w-5 h-5 animate-spin inline" /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-10 text-gray-400">No caregivers found</td></tr>
              ) : filtered.map(r => (
                <tr key={r.id} className="border-b border-gray-50 last:border-0">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-gray-900">{r.first_name} {r.last_name}</p>
                    {r.preferred_name && <p className="text-gray-400">&ldquo;{r.preferred_name}&rdquo;</p>}
                  </td>
                  <td className="py-3 px-4 text-gray-600">{r.profession || '—'}</td>
                  <td className="py-3 px-4 text-gray-600">{[r.city, r.state].filter(Boolean).join(', ') || '—'}</td>
                  <td className="py-3 px-4"><VerifyBadge status={r.verification_status} /></td>
                  <td className="py-3 px-4 text-gray-700">{r.rating?.toFixed?.(1) || '—'}</td>
                  <td className="py-3 px-4 text-gray-700">{r.total_shifts || 0}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex gap-1.5">
                      <IconBtn title="Verify" onClick={() => update(r.id, { verification_status: 'verified' }, 'Caregiver verified')} disabled={busy === r.id}>
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                      </IconBtn>
                      <IconBtn title="Reject" onClick={() => update(r.id, { verification_status: 'rejected' }, 'Caregiver rejected')} disabled={busy === r.id}>
                        <XCircle className="w-4 h-4 text-red-500" />
                      </IconBtn>
                      <IconBtn title={r.active ? 'Deactivate' : 'Activate'} onClick={() => update(r.id, { active: !r.active }, r.active ? 'Caregiver deactivated' : 'Caregiver activated')} disabled={busy === r.id}>
                        <Power className={`w-4 h-4 ${r.active ? 'text-green-600' : 'text-gray-400'}`} />
                      </IconBtn>
                    </div>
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

function VerifyBadge({ status }) {
  const map = {
    verified: { bg: 'bg-green-100', text: 'text-green-700', label: 'Verified' },
    pending: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'Pending' },
    under_review: { bg: 'bg-indigo-100', text: 'text-indigo-700', label: 'Under Review' },
    rejected: { bg: 'bg-red-100', text: 'text-red-700', label: 'Rejected' },
  };
  const s = map[status] || { bg: 'bg-gray-100', text: 'text-gray-600', label: '—' };
  return <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${s.bg} ${s.text}`}>{s.label}</span>;
}

function IconBtn({ children, ...props }) {
  return <button {...props} className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center disabled:opacity-50">{children}</button>;
}