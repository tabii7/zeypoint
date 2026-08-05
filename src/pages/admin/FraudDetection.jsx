import React, { useState, useEffect, useMemo } from 'react';
import { api } from '@/api/apiClient';
import {
  ShieldAlert, RefreshCw, Search, Loader2, Flag, Eye, CheckCircle2, XCircle,
  AlertTriangle, Ban, UserCheck, Building2, Gift, CreditCard, Mail, RefreshCcw,
  CalendarClock, Copy, BadgeAlert, KeyRound,
} from 'lucide-react';

const SIGNAL_META = {
  self_referral: { label: 'Self-Referral', icon: UserCheck },
  circular_referral: { label: 'Circular Referral', icon: RefreshCcw },
  duplicate_account: { label: 'Duplicate Account', icon: UserCheck },
  same_payout_account: { label: 'Shared Payout Account', icon: CreditCard },
  disposable_email: { label: 'Disposable Email', icon: Mail },
  duplicate_facility_ownership: { label: 'Duplicate Facility Ownership', icon: Building2 },
  reward_farming: { label: 'Reward Farming', icon: Gift },
  multiple_redemptions: { label: 'Multiple Redemptions', icon: Gift },
  disputed_activity: { label: 'Disputed Activity', icon: AlertTriangle },
  duplicate_shift_claim: { label: 'Suspicious Shift Claim', icon: CalendarClock },
  duplicate_timesheet: { label: 'Duplicate Timesheet', icon: Copy },
  expired_credential_use: { label: 'Expired Credential Use', icon: BadgeAlert },
  shared_credential: { label: 'Shared Credential', icon: KeyRound },
};

const SEVERITY_STYLE = {
  low: 'bg-blue-50 text-blue-700 border-blue-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  high: 'bg-orange-50 text-orange-700 border-orange-200',
  critical: 'bg-red-50 text-red-700 border-red-200',
};
const STATUS_STYLE = {
  flagged: 'bg-amber-100 text-amber-800',
  under_review: 'bg-blue-100 text-blue-800',
  confirmed: 'bg-red-100 text-red-800',
  cleared: 'bg-green-100 text-green-800',
};

export default function FraudDetection() {
  const [signals, setSignals] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [query, setQuery] = useState('');
  const [acting, setActing] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [s, me] = await Promise.all([
        api.entities.FraudSignal.list('-created_date', 200),
        api.auth.me().catch(() => null),
      ]);
      setSignals(s || []);
      setUser(me);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const runScan = async () => {
    setScanning(true);
    setScanResult(null);
    try {
      const res = await api.functions.invoke('detectFraudSignals', {});
      const d = res.data || res;
      setScanResult(d);
      await load();
    } finally {
      setScanning(false);
    }
  };

  const review = async (id, status) => {
    setActing(id);
    try {
      await api.entities.FraudSignal.update(id, {
        status,
        reviewed_by: user?.id || null,
        reviewed_at: new Date().toISOString(),
      });
      setSignals((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
    } finally {
      setActing(null);
    }
  };

  const stats = useMemo(() => {
    const c = { flagged: 0, under_review: 0, confirmed: 0, cleared: 0 };
    const sev = { critical: 0, high: 0, medium: 0, low: 0 };
    for (const s of signals) { c[s.status] = (c[s.status] || 0) + 1; if (sev[s.severity] != null) sev[s.severity]++; }
    return { c, sev, total: signals.length };
  }, [signals]);

  const filtered = useMemo(() => {
    return signals.filter((s) => {
      if (filterStatus !== 'all' && s.status !== filterStatus) return false;
      if (filterSeverity !== 'all' && s.severity !== filterSeverity) return false;
      if (query) {
        const q = query.toLowerCase();
        const meta = SIGNAL_META[s.signal_type]?.label || s.signal_type;
        if (!(`${s.entity_type} ${s.entity_id} ${s.signal_type} ${meta} ${s.description || ''}`.toLowerCase().includes(q))) return false;
      }
      return true;
    });
  }, [signals, filterStatus, filterSeverity, query]);

  return (
    <div className="min-h-full bg-[#f8f9fb]">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#1a1a4a] to-[#2E1A47] px-6 lg:px-10 py-7 text-white">
        <div className="flex items-center gap-3 mb-1">
          <ShieldAlert className="w-6 h-6 text-[#4FC3F7]" />
          <h1 className="text-2xl font-extrabold tracking-tight">AI Fraud Detection</h1>
        </div>
        <p className="text-white/70 text-sm max-w-2xl">Scan shift claims, timesheets, credentials, referrals, payouts, incentives and facilities for abuse patterns. Review and resolve flagged signals.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button onClick={runScan} disabled={scanning}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#4FC3F7] hover:bg-[#0288D1] text-white rounded-lg font-semibold text-sm disabled:opacity-60 transition-colors">
            {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            {scanning ? 'Scanning…' : 'Run Fraud Scan'}
          </button>
          {scanResult && (
            <span className="text-xs text-white/80 bg-white/10 px-3 py-1.5 rounded-lg">
              Scanned {scanResult.scanned?.users || 0} users · {scanResult.detected} patterns · {scanResult.created} new signals
            </span>
          )}
        </div>
      </div>

      <div className="px-6 lg:px-10 py-6 max-w-7xl mx-auto">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
          <StatCard label="Total Signals" value={stats.total} icon={ShieldAlert} tone="purple" />
          <StatCard label="Flagged" value={stats.c.flagged} icon={Flag} tone="amber" />
          <StatCard label="Under Review" value={stats.c.under_review} icon={Eye} tone="blue" />
          <StatCard label="Confirmed" value={stats.c.confirmed} icon={Ban} tone="red" />
          <StatCard label="Cleared" value={stats.c.cleared} icon={CheckCircle2} tone="green" />
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-[#E6E8EF] p-3 mb-4 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9AA0A6]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search type, entity, description…"
              className="w-full pl-9 pr-3 h-9 text-sm rounded-lg border border-[#E6E8EF] focus:border-[#0288D1] focus:ring-0 outline-none" />
          </div>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="h-9 text-sm rounded-lg border border-[#E6E8EF] px-2 outline-none">
            <option value="all">All statuses</option>
            <option value="flagged">Flagged</option>
            <option value="under_review">Under Review</option>
            <option value="confirmed">Confirmed</option>
            <option value="cleared">Cleared</option>
          </select>
          <select value={filterSeverity} onChange={(e) => setFilterSeverity(e.target.value)} className="h-9 text-sm rounded-lg border border-[#E6E8EF] px-2 outline-none">
            <option value="all">All severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        {/* List */}
        {loading ? (
          <div className="flex items-center justify-center py-16 text-[#667085]"><Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading signals…</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <ShieldAlert className="w-10 h-10 text-[#9AA0A6] mx-auto mb-3" />
            <p className="font-semibold text-[#172033]">No signals match your filters</p>
            <p className="text-sm text-[#667085] mt-1">Run a scan to detect new fraud patterns.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((s) => {
              const meta = SIGNAL_META[s.signal_type] || { label: s.signal_type, icon: AlertTriangle };
              const Icon = meta.icon;
              return (
                <div key={s.id} className="bg-white rounded-xl border border-[#E6E8EF] p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#F7F5FB] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-[#2E1A47]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm text-[#172033]">{meta.label}</p>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${SEVERITY_STYLE[s.severity] || ''}`}>{s.severity}</span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${STATUS_STYLE[s.status] || ''}`}>{s.status.replace('_', ' ')}</span>
                      </div>
                      <p className="text-xs text-[#667085] mt-1 leading-relaxed">{s.description}</p>
                      <p className="text-[10px] text-[#9AA0A6] mt-1.5">
                        {s.entity_type} · {s.entity_id}{s.reviewed_by ? ` · reviewed ${new Date(s.reviewed_at).toLocaleDateString()}` : ''}
                      </p>
                    </div>
                    {(s.status === 'flagged' || s.status === 'under_review') && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {s.status === 'flagged' && (
                          <button onClick={() => review(s.id, 'under_review')} disabled={acting === s.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0288D1] bg-[#E1F5FE] hover:bg-[#B3E5FC] rounded-lg disabled:opacity-50">
                            <Eye className="w-3.5 h-3.5" /> Review
                          </button>
                        )}
                        <button onClick={() => review(s.id, 'confirmed')} disabled={acting === s.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg disabled:opacity-50">
                          <Ban className="w-3.5 h-3.5" /> Confirm
                        </button>
                        <button onClick={() => review(s.id, 'cleared')} disabled={acting === s.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-green-700 bg-green-50 hover:bg-green-100 rounded-lg disabled:opacity-50">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Clear
                        </button>
                      </div>
                    )}
                    {acting === s.id && <Loader2 className="w-4 h-4 animate-spin text-[#667085] shrink-0" />}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, tone }) {
  const tones = {
    purple: 'bg-[#F7F5FB] text-[#2E1A47]', amber: 'bg-amber-50 text-amber-700',
    blue: 'bg-blue-50 text-blue-700', red: 'bg-red-50 text-red-700', green: 'bg-green-50 text-green-700',
  };
  return (
    <div className="bg-white rounded-xl border border-[#E6E8EF] p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-[#667085] font-medium">{label}</p>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${tones[tone] || tones.purple}`}><Icon className="w-4 h-4" /></div>
      </div>
      <p className="text-2xl font-extrabold text-[#172033] mt-1">{value}</p>
    </div>
  );
}