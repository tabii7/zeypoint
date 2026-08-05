import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/api/apiClient';
import {
  Building2, Search, Send, Mail, Phone, Globe, MapPin, AlertTriangle,
  RefreshCw, Inbox, Users, Sparkles
} from 'lucide-react';

const STATUS_COLORS = {
  discovered: 'bg-slate-100 text-slate-700',
  contacted: 'bg-blue-100 text-blue-700',
  replied: 'bg-amber-100 text-amber-800',
  interested: 'bg-emerald-100 text-emerald-700',
  declined: 'bg-rose-100 text-rose-700',
  bounced: 'bg-red-100 text-red-700',
  unsubscribed: 'bg-zinc-200 text-zinc-600',
  failed: 'bg-red-100 text-red-700',
};

const STATUS_TABS = ['all', 'discovered', 'contacted', 'replied', 'interested'];

const US_STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC'];

function StatCard({ icon: Icon, label, value, tint }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4">
      <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">{Icon && <Icon className="w-4 h-4" />}{label}</div>
      <div className={`mt-1 text-2xl font-bold ${tint || 'text-slate-900'}`}>{value}</div>
    </div>
  );
}

export default function AgencyOutreach() {
  const [prospects, setProspects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedStates, setSelectedStates] = useState(['GA']);
  const [perState, setPerState] = useState(20);
  const [batchSize, setBatchSize] = useState(25);
  const [dailyCap, setDailyCap] = useState(50);
  const [busy, setBusy] = useState(null);
  const [result, setResult] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.entities.PartnerProspect.list('-created_date', 200);
      setProspects(list || []);
    } catch {
      setProspects([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const stats = {
    total: prospects.length,
    withEmail: prospects.filter((p) => p.email && p.email.includes('@')).length,
    contacted: prospects.filter((p) => p.status === 'contacted').length,
    interested: prospects.filter((p) => p.status === 'interested' || p.status === 'replied').length,
  };

  const filtered = statusFilter === 'all' ? prospects : prospects.filter((p) => p.status === statusFilter);

  const discover = async () => {
    setBusy('discover'); setResult(null);
    try {
      const res = await api.functions.invoke('discoverAgencies', { states: selectedStates, per_state: Number(perState) });
      setResult(res.data);
      await load();
    } catch (e) { setResult({ error: e.message }); }
    setBusy(null);
  };

  const send = async () => {
    setBusy('send'); setResult(null);
    try {
      const res = await api.functions.invoke('sendAgencyIntros', {
        batch_size: Number(batchSize),
        daily_cap: Number(dailyCap),
      });
      setResult(res.data);
      await load();
    } catch (e) { setResult({ error: e.message }); }
    setBusy(null);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-1">
        <div className="w-10 h-10 rounded-xl bg-[#2E1A47] text-white flex items-center justify-center"><Building2 className="w-5 h-5" /></div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Agency Outreach</h1>
          <p className="text-sm text-slate-500">Discover home-health & care agencies, then send personalized intros from your Gmail.</p>
        </div>
      </div>

      <div className="mt-4 flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800">
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Protect your sender reputation</p>
          <p className="mt-0.5">Sending 1,000 cold emails at once can get your Gmail suspended. A daily cap keeps delivery healthy. Discovery data comes from public web search — some fields may be missing or inaccurate; verify before relying on them.</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={Users} label="Discovered" value={stats.total} />
        <StatCard icon={Mail} label="With email" value={stats.withEmail} tint="text-[#0288D1]" />
        <StatCard icon={Send} label="Contacted" value={stats.contacted} tint="text-[#0288D1]" />
        <StatCard icon={Inbox} label="Replied / Interested" value={stats.interested} tint="text-emerald-600" />
      </div>

      <div className="mt-6 grid lg:grid-cols-2 gap-4">
        {/* Discover panel */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Search className="w-4 h-4 text-[#0288D1]" />
            <h2 className="font-semibold text-slate-900">Discover agencies</h2>
          </div>
          <label className="block text-xs font-medium text-slate-600 mb-1">States</label>
          {selectedStates.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {selectedStates.map((s) => (
                <span key={s} className="inline-flex items-center gap-1 bg-[#2E1A47]/10 text-[#2E1A47] text-xs font-semibold px-2 py-1 rounded-full">
                  {s}
                  <button type="button" onClick={() => setSelectedStates(selectedStates.filter((x) => x !== s))} className="text-[#2E1A47]/60 hover:text-[#2E1A47] leading-none">×</button>
                </span>
              ))}
            </div>
          )}
          <select
            value=""
            onChange={(e) => { if (e.target.value && !selectedStates.includes(e.target.value)) setSelectedStates([...selectedStates, e.target.value]); }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm mb-3 bg-white"
          >
            <option value="">+ Add a state…</option>
            {US_STATES.filter((s) => !selectedStates.includes(s)).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <label className="block text-xs font-medium text-slate-600 mb-1">Per state (max 50)</label>
          <input type="number" min="1" max="50" value={perState} onChange={(e) => setPerState(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm mb-4" />
          <button onClick={discover} disabled={busy === 'discover'} className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold py-2.5 disabled:opacity-60">
            {busy === 'discover' ? <><RefreshCw className="w-4 h-4 animate-spin" /> Discovering…</> : <><Sparkles className="w-4 h-4" /> Discover agencies</>}
          </button>
          <p className="mt-2 text-xs text-slate-400">Run across many states to build toward 1,000. Duplicates are skipped automatically.</p>
        </div>

        {/* Send panel */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Send className="w-4 h-4 text-[#0288D1]" />
            <h2 className="font-semibold text-slate-900">Send intros</h2>
          </div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Batch size (this run, max 100)</label>
          <input type="number" min="1" max="100" value={batchSize} onChange={(e) => setBatchSize(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm mb-3" />
          <label className="block text-xs font-medium text-slate-600 mb-1">Daily cap (protects Gmail)</label>
          <input type="number" min="1" max="500" value={dailyCap} onChange={(e) => setDailyCap(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm mb-4" />
          <button onClick={send} disabled={busy === 'send'} className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0288D1] text-white text-sm font-semibold py-2.5 disabled:opacity-60">
            {busy === 'send' ? <><RefreshCw className="w-4 h-4 animate-spin" /> Sending…</> : <><Mail className="w-4 h-4" /> Send intros from Gmail</>}
          </button>
          <p className="mt-2 text-xs text-slate-400">Only prospects with an email are emailed. Sent from info.zeypoint@gmail.com once connected.</p>
        </div>
      </div>

      {result && (
        <div className="mt-4 bg-white rounded-2xl border border-slate-200 p-4 text-sm">
          {result.error ? (
            <span className="text-rose-600">Error: {result.error}</span>
          ) : (
            <pre className="whitespace-pre-wrap text-slate-700">{JSON.stringify(result, null, 2)}</pre>
          )}
        </div>
      )}

      {/* Prospects list */}
      <div className="mt-6 flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">Prospects</h2>
        <button onClick={load} className="text-sm text-[#0288D1] inline-flex items-center gap-1"><RefreshCw className="w-4 h-4" /> Refresh</button>
      </div>
      <div className="mt-2 flex gap-2 overflow-x-auto zey-no-scrollbar pb-1">
        {STATUS_TABS.map((s) => (
          <button key={s} onClick={() => setStatusFilter(s)} className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${statusFilter === s ? 'bg-[#2E1A47] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            {s === 'all' ? 'All' : s}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-10 text-center text-slate-400 text-sm">Loading prospects…</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-slate-400 text-sm">No prospects yet. Discover agencies above.</div>
      ) : (
        <div className="mt-3 space-y-2">
          {filtered.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900 truncate">{p.name}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${STATUS_COLORS[p.status] || 'bg-slate-100 text-slate-600'}`}>{p.status}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1"><Building2 className="w-3.5 h-3.5" />{p.agency_type || 'other'}</span>
                  {p.city && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{p.city}, {p.state}</span>}
                  {p.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{p.phone}</span>}
                  {p.email && <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{p.email}</span>}
                  {p.website && <span className="inline-flex items-center gap-1"><Globe className="w-3.5 h-3.5" /><a href={p.website} target="_blank" rel="noreferrer" className="text-[#0288D1] underline truncate max-w-[160px]">{p.website}</a></span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}