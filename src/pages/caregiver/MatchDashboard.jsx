import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { Bell, MapPin, Clock, DollarSign, ShieldCheck, Loader2, Check, Bookmark, X, ChevronRight, Sparkles, AlertTriangle, Calendar, Zap } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
function classificationColor(c) {
  switch (c) {
    case "Exceptional Match": return "#159447";
    case "Strong Match": return "#0288D1";
    case "Good Match": return "#4FC3F7";
    case "Possible Match": return "#FFA000";
    case "Do Not Prioritize": return "#9E9E9E";
    default: return "#D93045";
  }
}

const TABS = [
  { id: 'best', label: 'Best' },
  { id: 'new', label: 'New' },
  { id: 'urgent', label: 'Urgent' },
  { id: 'nearby', label: 'Nearby' },
  { id: 'highpay', label: 'High Pay' },
  { id: 'today', label: 'Today' },
  { id: 'ineligible', label: 'Action Needed' },
];

export default function MatchDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState([]);
  const [tab, setTab] = useState('best');
  const [acting, setActing] = useState(null);
  const [reasonFor, setReasonFor] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const me = await api.auth.me();
        const list = await api.entities.MatchResult.filter({ candidate_user_id: me.id }, '-score', 80);
        setMatches(list || []);
      } catch {}
      setLoading(false);
    })();
  }, []);

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const eligible = matches.filter(m => m.eligible);
  const ineligible = matches.filter(m => !m.eligible);

  const buckets = {
    best: eligible.filter(m => m.score >= 85).sort((a, b) => b.score - a.score),
    new: eligible.filter(m => m.created_date && (now - new Date(m.created_date)) < 86400000).sort((a, b) => b.score - a.score),
    urgent: eligible.filter(m => /urgent|night|weekend|holiday/i.test(m.shift_type || '') || /urgent/i.test(m.shift_kind || '')).sort((a, b) => b.score - a.score),
    nearby: [...eligible].filter(m => m.distance_miles != null).sort((a, b) => (a.distance_miles || 999) - (b.distance_miles || 999)),
    highpay: [...eligible].sort((a, b) => (b.hourly_rate || 0) - (a.hourly_rate || 0)),
    today: eligible.filter(m => m.shift_date === todayStr).sort((a, b) => b.score - a.score),
    ineligible,
  };

  const list = buckets[tab] || [];

  async function act(m, status, extra) {
    setActing(m.id);
    try {
      if (status === 'accepted') {
        // Emergency shifts auto-book the first qualified responder; normal shifts create a pending application.
        const res = await api.functions.invoke('claimEmergencyShift', { shift_id: m.shift_id }).catch(() => null);
        const data = res && (res.data || res);
        if (data && data.emergency && data.assigned) {
          await api.entities.MatchResult.update(m.id, { status: 'booked' }).catch(() => {});
          setMatches(prev => prev.map(x => x.id === m.id ? { ...x, status: 'booked', _eta: data.eta_minutes } : x));
          setActing(null);
          return;
        }
        if (data && data.emergency && data.already_taken) {
          await api.entities.MatchResult.update(m.id, { status: 'expired' }).catch(() => {});
          setMatches(prev => prev.map(x => x.id === m.id ? { ...x, status: 'expired' } : x));
          setActing(null);
          return;
        }
        await api.entities.ShiftApplication.create({
          shift_id: m.shift_id,
          caregiver_user_id: m.candidate_user_id,
          facility_id: m.facility_id,
          facility_name: m.facility_name,
          position: m.position,
          shift_date: m.shift_date,
          application_status: 'pending',
        }).catch(() => {});
      }
      await api.entities.MatchResult.update(m.id, { status, ...(extra || {}) });
      setMatches(prev => prev.map(x => x.id === m.id ? { ...x, status, ...(extra || {}) } : x));
    } catch {}
    setActing(null);
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#F6F8FB]">
      <div className="zey-gradient-hero px-5 pt-5 pb-6 rounded-b-[28px]">
        <div className="flex items-center justify-between">
          <ZeypointLogo size={24} to="/app" />
          <Link to="/app/notifications"><Bell className="w-5 h-5 text-white/90" /></Link>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center"><Sparkles className="w-5 h-5 text-white" /></div>
          <div>
            <h1 className="text-xl font-extrabold text-white">AI Match Dashboard</h1>
            <p className="text-white/70 text-[12px]">Curated shifts matched to you — with reasons.</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-4 -mt-3">
        <div className="flex gap-2 overflow-x-auto zey-no-scrollbar pb-2">
          {TABS.map(t => {
            const count = (buckets[t.id] || []).length;
            const active = tab === t.id;
            return (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-semibold border ${active ? 'bg-[#0288D1] text-white border-[#0288D1]' : 'bg-white text-gray-600 border-gray-200'}`}>
                {t.label} {count > 0 && <span className={active ? 'text-white/80' : 'text-gray-400'}>·{count}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-4 pt-2 pb-6 space-y-3">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-[#0288D1]" /></div>
        ) : list.length === 0 ? (
          <EmptyTab tab={tab} />
        ) : (
          list.map(m => <MatchCard key={m.id} m={m} acting={acting} onAccept={() => act(m, 'accepted')} onSave={() => act(m, 'saved')} onDecline={() => setReasonFor(m)} />)
        )}
      </div>

      {reasonFor && (
        <ReasonSheet
          onClose={() => setReasonFor(null)}
          reasons={['Pay too low', 'Too far away', 'Wrong shift', 'Wrong facility type', 'Unavailable', 'Missing information', 'Do not recommend this employer']}
          onSubmit={(r) => { act(reasonFor, 'declined', { decline_reason: r }); setReasonFor(null); }}
        />
      )}
    </div>
  );
}

function MatchCard({ m, acting, onAccept, onSave, onDecline }) {
  const color = classificationColor(m.classification);
  const factors = m.factors || {};
  const reasonBullets = (m.explanation || '').split('. ').filter(Boolean).slice(0, 4);
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-soft p-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: color }}>{m.score}%</span>
            <span className="text-[11px] font-semibold" style={{ color }}>{m.classification}</span>
          </div>
          <p className="font-bold text-gray-900 mt-1.5">{m.position} · {m.facility_name}</p>
        </div>
        {m.distance_miles != null && (
          <span className="text-[11px] text-gray-500 flex items-center gap-0.5"><MapPin className="w-3 h-3" />{m.distance_miles.toFixed(1)} mi</span>
        )}
      </div>

      <div className="flex flex-wrap gap-3 mt-2 text-[12px] text-gray-600">
        <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{fmtDate(m.shift_date)}</span>
        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{m.shift_type || 'Day'}</span>
        <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />${m.hourly_rate}/hr</span>
      </div>

      {/* Why you were matched */}
      <div className="mt-3 rounded-xl bg-[#F6F8FB] p-3">
        <p className="text-[11px] font-bold text-gray-500 mb-1">WHY YOU RECEIVED THIS JOB</p>
        <ul className="space-y-1">
          {reasonBullets.map((r, i) => (
            <li key={i} className="text-[12px] text-gray-700 flex items-start gap-1.5"><Check className="w-3 h-3 text-[#0288D1] mt-0.5 shrink-0" />{r.replace(/\.$/, '')}</li>
          ))}
        </ul>
      </div>

      {m.status === 'booked' ? (
        <div className="mt-3 rounded-xl bg-[#159447]/10 p-2.5 text-[12px] font-semibold text-[#159447] flex items-center gap-1.5"><Zap className="w-4 h-4" /> Booked · ETA {m._eta || 25} min</div>
      ) : m.status === 'expired' ? (
        <div className="mt-3 text-[12px] font-semibold text-gray-400 flex items-center gap-1"><X className="w-4 h-4" /> Already filled</div>
      ) : m.status === 'accepted' ? (
        <div className="mt-3 text-[12px] font-semibold text-[#159447] flex items-center gap-1"><Check className="w-4 h-4" /> Applied</div>
      ) : m.status === 'saved' ? (
        <div className="mt-3 text-[12px] font-semibold text-[#0288D1] flex items-center gap-1"><Bookmark className="w-4 h-4" /> Saved</div>
      ) : m.status === 'declined' ? (
        <div className="mt-3 text-[12px] font-semibold text-gray-400 flex items-center gap-1"><X className="w-4 h-4" /> Not interested{m.decline_reason ? ` · ${m.decline_reason}` : ''}</div>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button onClick={onAccept} disabled={acting === m.id} className="h-9 rounded-xl bg-[#0288D1] text-white text-[12px] font-bold flex items-center justify-center gap-1 disabled:opacity-50">
            {acting === m.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <><Check className="w-3.5 h-3.5" /> Accept</>}
          </button>
          <button onClick={onSave} disabled={acting === m.id} className="h-9 rounded-xl border border-gray-200 text-gray-700 text-[12px] font-bold flex items-center justify-center gap-1"><Bookmark className="w-3.5 h-3.5" /> Save</button>
          <button onClick={onDecline} className="h-9 rounded-xl border border-gray-200 text-gray-500 text-[12px] font-bold flex items-center justify-center gap-1"><X className="w-3.5 h-3.5" /> No</button>
        </div>
      )}
      <Link to={`/app/shifts/${m.shift_id}`} className="mt-2 flex items-center justify-between text-[12px] text-[#0288D1] font-semibold">
        View full shift details <ChevronRight className="w-4 h-4" />
      </Link>
    </div>
  );
}

function EmptyTab({ tab }) {
  if (tab === 'ineligible') {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-soft p-6 text-center">
        <ShieldCheck className="w-10 h-10 text-[#159447] mx-auto" />
        <p className="font-bold text-gray-900 mt-2">All clear — no blockers</p>
        <p className="text-[12px] text-gray-500 mt-1">You're eligible for all matched shifts. Keep your credentials current.</p>
        <Link to="/app/profile/documents" className="inline-flex mt-3 px-4 py-2 rounded-xl bg-[#0288D1] text-white text-[12px] font-bold">Manage credentials</Link>
      </div>
    );
  }
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-soft p-6 text-center">
      <Sparkles className="w-10 h-10 text-[#0288D1] mx-auto" />
      <p className="font-bold text-gray-900 mt-2">No matches here yet</p>
      <p className="text-[12px] text-gray-500 mt-1">New matches appear automatically as facilities post shifts.</p>
    </div>
  );
}

function ReasonSheet({ reasons, onClose, onSubmit }) {
  const [r, setR] = useState(null);
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end" onClick={onClose}>
      <div className="bg-white w-full rounded-t-3xl p-5" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-gray-900">Why not interested?</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <p className="text-[12px] text-gray-500 mb-3">Your feedback improves future matches.</p>
        <div className="space-y-2">
          {reasons.map(reason => (
            <button key={reason} onClick={() => setR(reason)} className={`w-full text-left px-3 py-2.5 rounded-xl border text-[13px] ${r === reason ? 'border-[#0288D1] bg-[#0288D1]/5 text-[#0288D1] font-semibold' : 'border-gray-200 text-gray-700'}`}>
              {reason}
            </button>
          ))}
        </div>
        <button disabled={!r} onClick={() => onSubmit(r)} className="mt-4 w-full h-11 rounded-xl bg-[#0288D1] text-white font-bold disabled:opacity-40">Submit</button>
      </div>
    </div>
  );
}

function fmtDate(d) {
  if (!d) return '';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}