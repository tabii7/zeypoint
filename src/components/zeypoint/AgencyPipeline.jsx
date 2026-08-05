import React, { useState, useEffect, useMemo } from 'react';
import { api } from '@/api/apiClient';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Building2, Send, Inbox, ThumbsUp, RefreshCw, Search, XCircle } from 'lucide-react';

const STAGE_FILL = {
  discovered: '#94a3b8',
  contacted: '#0288D1',
  replied: '#f59e0b',
  interested: '#159447',
};

const STAGES = [
  { key: 'discovered', label: 'Discovered', icon: Building2, dot: 'bg-slate-400', chip: 'bg-slate-100 text-slate-700' },
  { key: 'contacted', label: 'Contacted', icon: Send, dot: 'bg-[#0288D1]', chip: 'bg-blue-50 text-[#0288D1]' },
  { key: 'replied', label: 'Replied', icon: Inbox, dot: 'bg-amber-500', chip: 'bg-amber-50 text-amber-700' },
  { key: 'interested', label: 'Interested', icon: ThumbsUp, dot: 'bg-[#159447]', chip: 'bg-emerald-50 text-[#159447]' },
];
const TERMINAL = ['declined', 'bounced', 'unsubscribed', 'failed'];

function fmtDate(d) {
  if (!d) return '—';
  try { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); } catch { return '—'; }
}

export default function AgencyPipeline() {
  const [prospects, setProspects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const list = await api.entities.PartnerProspect.list('-created_date', 1000);
      setProspects(list || []);
    } catch { setProspects([]); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const byStatus = useMemo(() => {
    const m = {};
    prospects.forEach((p) => { m[p.status] = (m[p.status] || 0) + 1; });
    return m;
  }, [prospects]);

  const total = prospects.length;
  const withEmail = prospects.filter((p) => p.email && p.email.includes('@')).length;
  const contacted = byStatus['contacted'] || 0;
  const replied = byStatus['replied'] || 0;
  const interested = byStatus['interested'] || 0;
  const terminal = TERMINAL.reduce((s, k) => s + (byStatus[k] || 0), 0);
  const conversion = contacted ? Math.round(((replied + interested) / contacted) * 100) : 0;

  const stageProspects = (key) => prospects.filter((p) => p.status === key).slice(0, 8);

  const chartData = useMemo(() => [
    ...STAGES.map((s) => ({ name: s.label, count: byStatus[s.key] || 0, fill: STAGE_FILL[s.key] })),
    { name: 'Declined/Bounced', count: terminal, fill: '#f43f5e' },
  ], [byStatus, terminal]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return prospects.slice(0, 50);
    return prospects.filter((p) =>
      (p.name || '').toLowerCase().includes(q) ||
      (p.email || '').toLowerCase().includes(q) ||
      (p.state || '').toLowerCase().includes(q)
    ).slice(0, 50);
  }, [prospects, query]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-500">Pipeline for the 1,000-agency national outreach. Replies land in info.zeypoint@gmail.com; mark prospects as replied/interested as they respond.</p>
        <button onClick={load} className="text-xs text-[#0288D1] inline-flex items-center gap-1"><RefreshCw className="w-3.5 h-3.5" /> Refresh</button>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
        <Kpi label="Total prospects" value={total} />
        <Kpi label="With email" value={withEmail} tone="blue" />
        <Kpi label="Contacted" value={contacted} tone="blue" />
        <Kpi label="Replied" value={replied} tone="amber" />
        <Kpi label="Interested" value={interested} tone="green" />
        <Kpi label="Conversion" value={`${conversion}%`} sub={`${replied + interested}/${contacted}`} tone="green" />
      </div>

      {terminal > 0 && (
        <div className="inline-flex items-center gap-1.5 text-xs text-gray-500">
          <XCircle className="w-3.5 h-3.5 text-rose-400" /> {terminal} declined / bounced / unsubscribed
        </div>
      )}

      {/* Pipeline chart */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4">
        <h3 className="text-sm font-bold text-gray-900 mb-3">Pipeline by stage</h3>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 24, top: 0, bottom: 0 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: '#f3f4f6' }} contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }} />
              <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={22}>
                {chartData.map((d, i) => <Cell key={i} fill={d.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Pipeline board */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {STAGES.map((s) => {
          const Icon = s.icon;
          const items = stageProspects(s.key);
          return (
            <div key={s.key} className="bg-white rounded-2xl border border-gray-200 shadow-sm flex flex-col min-h-[180px]">
              <div className="flex items-center justify-between px-3 py-2.5 border-b border-gray-100">
                <div className="flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5 text-gray-500" />
                  <span className="text-xs font-semibold text-gray-700">{s.label}</span>
                  <span className={`w-2 h-2 rounded-full ${s.dot}`} />
                </div>
                <span className="text-sm font-bold text-gray-900">{byStatus[s.key] || 0}</span>
              </div>
              <div className="p-2 space-y-1.5 overflow-y-auto zey-no-scrollbar flex-1">
                {items.length === 0 ? (
                  <p className="text-[11px] text-gray-300 px-1 py-2">None yet</p>
                ) : items.map((p) => (
                  <div key={p.id} className="rounded-lg bg-gray-50 px-2 py-1.5">
                    <p className="text-xs font-semibold text-gray-800 truncate">{p.name}</p>
                    <div className="flex items-center justify-between mt-0.5">
                      <span className="text-[10px] text-gray-400">{p.state || '—'}</span>
                      <span className="text-[10px] text-gray-400">{s.key === 'discovered' ? 'not sent' : fmtDate(p.contacted_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Searchable table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex items-center gap-2 px-3 py-2.5 border-b border-gray-100">
          <Search className="w-4 h-4 text-gray-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, state…" className="flex-1 text-sm outline-none bg-transparent" />
          <span className="text-[11px] text-gray-400">{filtered.length} shown</span>
        </div>
        {loading ? (
          <div className="p-6 text-center text-sm text-gray-400">Loading prospects…</div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-center text-sm text-gray-400">No prospects yet. Discover agencies from Agency Outreach.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filtered.map((p) => (
              <div key={p.id} className="flex items-center gap-3 px-3 py-2.5">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{p.name}</p>
                  <p className="text-[11px] text-gray-400">{p.agency_type || 'other'} · {p.city ? `${p.city}, ` : ''}{p.state || '—'}{p.email ? ` · ${p.email}` : ''}</p>
                </div>
                <div className="text-right">
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${stageChip(p.status)}`}>{p.status}</span>
                  <p className="text-[10px] text-gray-400 mt-0.5">Last contact: {fmtDate(p.contacted_at)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function stageChip(status) {
  const map = {
    discovered: 'bg-slate-100 text-slate-700',
    contacted: 'bg-blue-50 text-[#0288D1]',
    replied: 'bg-amber-50 text-amber-700',
    interested: 'bg-emerald-50 text-[#159447]',
    declined: 'bg-rose-50 text-rose-600',
    bounced: 'bg-red-50 text-red-600',
    unsubscribed: 'bg-zinc-100 text-zinc-500',
    failed: 'bg-red-50 text-red-600',
  };
  return map[status] || 'bg-gray-100 text-gray-500';
}

function Kpi({ label, value, sub, tone = 'slate' }) {
  const tones = { slate: 'text-gray-900', blue: 'text-[#0288D1]', amber: 'text-amber-600', green: 'text-[#159447]' };
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-3 shadow-sm">
      <p className="text-[10px] text-gray-500">{label}</p>
      <p className={`text-lg font-bold ${tones[tone]}`}>{value}</p>
      {sub && <p className="text-[9px] text-gray-400">{sub}</p>}
    </div>
  );
}