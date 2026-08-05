import React, { useState, useEffect, useMemo } from 'react';
import { api } from '@/api/apiClient';
import { Loader2, Search, FileCheck2, FileWarning, ClipboardList } from 'lucide-react';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import { REQUIRED_DOC_GROUPS, docsByGroup } from '@/lib/credentialing';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'complete', label: 'Complete' },
  { key: 'incomplete', label: 'Missing docs' },
  { key: 'none', label: 'Not started' },
];

const ONB_LABEL = {
  draft: 'Draft',
  submitted: 'Submitted',
  under_review: 'Under Review',
  more_info_required: 'More Info',
  approved: 'Approved',
  suspended: 'Suspended',
  rejected: 'Rejected',
  expired: 'Expired',
};

export default function CaregiverDocumentProgress() {
  const [profiles, setProfiles] = useState(null);
  const [docs, setDocs] = useState(null);
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const [p, d] = await Promise.all([
        api.entities.CaregiverProfile.list('-created_date', 500),
        api.entities.CaregiverDocument.list('-created_date', 500),
      ]);
      setProfiles(p);
      setDocs(d);
    } catch {
      setProfiles([]); setDocs([]);
    }
  }

  const docsByUser = useMemo(() => {
    const map = {};
    (docs || []).forEach((d) => {
      (map[d.user_id] = map[d.user_id] || []).push(d);
    });
    return map;
  }, [docs]);

  const rows = useMemo(() => {
    if (!profiles) return [];
    return profiles.map((p) => {
      const userDocs = docsByUser[p.user_id] || [];
      const groups = docsByGroup(userDocs);
      const done = groups.filter((g) => g.uploaded).length;
      const missing = groups.filter((g) => !g.uploaded).map((g) => g.label);
      return {
        ...p,
        groups, done, total: groups.length,
        complete: done === groups.length,
        started: userDocs.length > 0,
        missing,
        docCount: userDocs.length,
      };
    });
  }, [profiles, docsByUser]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const matchesTab =
        tab === 'all' ? true :
        tab === 'complete' ? r.complete :
        tab === 'incomplete' ? r.started && !r.complete :
        !r.started;
      const hay = `${r.first_name || ''} ${r.last_name || ''} ${r.preferred_name || ''} ${r.profession || ''} ${r.state || ''}`.toLowerCase();
      return matchesTab && (!q || hay.includes(q.toLowerCase()));
    });
  }, [rows, tab, q]);

  const stats = useMemo(() => ({
    total: rows.length,
    complete: rows.filter((r) => r.complete).length,
    incomplete: rows.filter((r) => r.started && !r.complete).length,
    none: rows.filter((r) => !r.started).length,
  }), [rows]);

  return (
    <div>
      <AdminPageHeader
        title="Document Submission Progress"
        subtitle="See which caregivers have completed onboarding documents and who still has missing items"
      />
      <div className="p-6 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard icon={ClipboardList} label="Total caregivers" value={stats.total} tone="indigo" />
          <StatCard icon={FileCheck2} label="Fully complete" value={stats.complete} tone="green" />
          <StatCard icon={FileWarning} label="Missing docs" value={stats.incomplete} tone="amber" />
          <StatCard icon={FileWarning} label="Not started" value={stats.none} tone="gray" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {TABS.map((t) => {
            const count = t.key === 'all' ? stats.total : t.key === 'complete' ? stats.complete : t.key === 'incomplete' ? stats.incomplete : stats.none;
            return (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-full ${tab === t.key ? 'bg-[#6366f1] text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
                {t.label} ({count})
              </button>
            );
          })}
          <div className="relative ml-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, role, state..."
              className="pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none w-64" />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400">
                <th className="text-left py-3 px-4 font-semibold">Caregiver</th>
                <th className="text-left py-3 px-4 font-semibold">Profession</th>
                <th className="text-left py-3 px-4 font-semibold">Onboarding</th>
                <th className="text-left py-3 px-4 font-semibold w-64">Document progress</th>
                <th className="text-left py-3 px-4 font-semibold">Missing items</th>
                <th className="text-left py-3 px-4 font-semibold">Files</th>
              </tr>
            </thead>
            <tbody>
              {!profiles ? (
                <tr><td colSpan={6} className="text-center py-10 text-gray-400"><Loader2 className="w-5 h-5 animate-spin inline" /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-10 text-gray-400">No caregivers found</td></tr>
              ) : filtered.map((r) => (
                <tr key={r.id} className="border-b border-gray-50 last:border-0">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-gray-900">{r.first_name} {r.last_name}</p>
                    {r.preferred_name && <p className="text-gray-400">&ldquo;{r.preferred_name}&rdquo;</p>}
                  </td>
                  <td className="py-3 px-4 text-gray-600">{r.profession || '—'}</td>
                  <td className="py-3 px-4"><OnbBadge status={r.onboarding_status} /></td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full ${r.complete ? 'bg-green-500' : 'bg-amber-500'}`} style={{ width: `${(r.done / r.total) * 100}%` }} />
                      </div>
                      <span className={`text-[11px] font-semibold ${r.complete ? 'text-green-700' : 'text-amber-700'}`}>{r.done}/{r.total}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-600">
                    {r.complete ? <span className="text-green-600 font-semibold">All submitted</span> : r.missing.join(', ')}
                  </td>
                  <td className="py-3 px-4 text-gray-700">{r.docCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600',
    green: 'bg-green-50 text-green-600',
    amber: 'bg-amber-50 text-amber-600',
    gray: 'bg-gray-100 text-gray-500',
  };
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-3">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${tones[tone]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-xl font-bold text-gray-900">{value}</p>
        <p className="text-[11px] text-gray-500">{label}</p>
      </div>
    </div>
  );
}

function OnbBadge({ status }) {
  const map = {
    approved: { bg: 'bg-green-100', text: 'text-green-700' },
    submitted: { bg: 'bg-blue-100', text: 'text-blue-700' },
    under_review: { bg: 'bg-indigo-100', text: 'text-indigo-700' },
    more_info_required: { bg: 'bg-amber-100', text: 'text-amber-700' },
    suspended: { bg: 'bg-red-100', text: 'text-red-700' },
    rejected: { bg: 'bg-red-100', text: 'text-red-700' },
    expired: { bg: 'bg-gray-200', text: 'text-gray-600' },
    draft: { bg: 'bg-gray-100', text: 'text-gray-500' },
  };
  const s = map[status] || map.draft;
  return <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${s.bg} ${s.text}`}>{ONB_LABEL[status] || 'Draft'}</span>;
}