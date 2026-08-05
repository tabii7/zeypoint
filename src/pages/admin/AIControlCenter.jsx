import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { Loader2, Save, Play, Pause, Sliders, ShieldCheck, BarChart3, AlertTriangle } from 'lucide-react';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';

const WEIGHTS = [
  { key: 'availability', label: 'Availability', hint: 'Calendar fit for the shift' },
  { key: 'distance', label: 'Distance & Travel', hint: 'Within service radius, travel time' },
  { key: 'experience', label: 'Relevant Experience', hint: 'Years in role & facility type' },
  { key: 'skills', label: 'Skills & Specialty', hint: 'Required vs preferred skills' },
  { key: 'shift_pref', label: 'Shift Preference', hint: 'Day/evening/night/weekend match' },
  { key: 'pay', label: 'Pay Expectation', hint: 'Offered rate vs candidate minimum' },
  { key: 'facility_type', label: 'Facility-Type Experience', hint: 'Prior work in this setting' },
  { key: 'ratings', label: 'Ratings & Reliability', hint: 'Attendance, punctuality, feedback' },
  { key: 'preferences', label: 'Candidate Preferences', hint: 'Stated working preferences' },
];

export default function AIControlCenter() {
  const [loading, setLoading] = useState(true);
  const [weight, setWeight] = useState(null);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [recent, setRecent] = useState([]);
  const [stats, setStats] = useState({});

  useEffect(() => {
    (async () => {
      await loadWeight();
      await loadAudit();
      setLoading(false);
    })();
  }, []);

  async function loadWeight() {
    try {
      const list = await api.entities.MatchWeight.filter({ is_active: true }, '-created_date', 1);
      if (list && list[0]) setWeight(list[0]);
      else setWeight({ name: 'Default Engine Weights', is_active: true, availability: 20, distance: 15, experience: 15, skills: 15, shift_pref: 10, pay: 10, facility_type: 5, ratings: 5, preferences: 5 });
    } catch {}
  }

  async function loadAudit() {
    try {
      const list = await api.entities.MatchResult.list('-created_date', 40);
      setRecent(list || []);
      const s = {};
      (list || []).forEach(m => { s[m.classification] = (s[m.classification] || 0) + 1; });
      setStats(s);
    } catch {}
  }

  async function save() {
    setSaving(true);
    try {
      if (weight.id) await api.entities.MatchWeight.update(weight.id, weight);
      else { const created = await api.entities.MatchWeight.create(weight); setWeight(created); }
    } catch {}
    setSaving(false);
  }

  async function runNow() {
    setRunning(true);
    setRunResult(null);
    try {
      const res = await api.functions.invoke('runMatching', {});
      setRunResult(res.data);
      await loadAudit();
    } catch (e) { setRunResult({ error: e.message }); }
    setRunning(false);
  }

  function togglePause() {
    setWeight(w => ({ ...w, is_active: !w.is_active }));
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-[#0288D1]" /></div>;

  const totalWeight = WEIGHTS.reduce((s, w) => s + (Number(weight[w.key]) || 0), 0);

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-5xl mx-auto">
      <AdminPageHeader title="AI Matching Control Center" subtitle="Tune weights, run the engine, and audit recommendations." />

      {/* Engine status + run */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-soft p-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${weight?.is_active ? 'bg-[#159447]' : 'bg-gray-400'}`} />
            <span className="font-bold text-gray-900">{weight?.is_active ? 'Engine Active' : 'Engine Paused'}</span>
          </div>
          <div className="flex gap-2">
            <button onClick={togglePause} className="px-3 py-2 rounded-xl border border-gray-200 text-[13px] font-semibold text-gray-700 flex items-center gap-1.5">
              {weight?.is_active ? <><Pause className="w-4 h-4" /> Pause</> : <><Play className="w-4 h-4" /> Resume</>}
            </button>
            <button onClick={runNow} disabled={running} className="px-4 py-2 rounded-xl bg-[#0288D1] text-white text-[13px] font-bold flex items-center gap-1.5 disabled:opacity-50">
              {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />} Run matching now
            </button>
          </div>
        </div>
        {runResult && (
          <div className={`mt-3 rounded-xl p-3 text-[13px] ${runResult.error ? 'bg-red-50 text-red-700' : 'bg-green-50 text-[#159447]'}`}>
            {runResult.error ? `Error: ${runResult.error}` : `Evaluated ${runResult.shifts} shifts · ${runResult.totalResults} candidate matches · ${runResult.notified} notifications sent.`}
          </div>
        )}
      </div>

      {/* Weights */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-soft p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#2E1A47]" />
            <h3 className="font-bold text-gray-900">Match Factor Weights</h3>
          </div>
          <span className={`text-[12px] font-bold px-2.5 py-1 rounded-full ${totalWeight === 100 ? 'bg-green-100 text-[#159447]' : 'bg-amber-100 text-amber-700'}`}>Total: {totalWeight}</span>
        </div>
        <p className="text-[12px] text-gray-500 mb-4">License & mandatory credentials are a required gate (not weighted). Adjust the factors below — changes apply on the next matching run.</p>
        <div className="space-y-3">
          {WEIGHTS.map(w => (
            <div key={w.key} className="flex items-center gap-3">
              <div className="flex-1">
                <label className="text-[13px] font-semibold text-gray-800">{w.label}</label>
                <p className="text-[11px] text-gray-400">{w.hint}</p>
              </div>
              <input
                type="number" min={0} max={100}
                value={weight[w.key] ?? 0}
                onChange={e => setWeight(prev => ({ ...prev, [w.key]: Number(e.target.value) }))}
                className="w-16 text-center px-2 py-1.5 rounded-lg border border-gray-200 text-[13px] font-bold"
              />
            </div>
          ))}
        </div>
        <button onClick={save} disabled={saving} className="mt-4 px-4 py-2.5 rounded-xl bg-[#2E1A47] text-white text-[13px] font-bold flex items-center gap-1.5 disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save weights
        </button>
      </div>

      {/* Safety notice */}
      <div className="bg-[#2E1A47]/5 rounded-2xl border border-[#2E1A47]/10 p-4 flex gap-3">
        <ShieldCheck className="w-5 h-5 text-[#2E1A47] shrink-0" />
        <div>
          <p className="font-bold text-[#2E1A47] text-[13px]">Safety & Fairness</p>
          <p className="text-[12px] text-gray-600 mt-0.5">The engine never ranks on protected characteristics. Expired or invalid licenses can never be overridden by AI or admins. Every decision is audit-logged.</p>
        </div>
      </div>

      {/* Stats */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-soft p-5">
        <div className="flex items-center gap-2 mb-3"><BarChart3 className="w-5 h-5 text-[#0288D1]" /><h3 className="font-bold text-gray-900">Recent Match Distribution</h3></div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {['Exceptional Match', 'Strong Match', 'Good Match', 'Possible Match', 'Do Not Prioritize', 'Ineligible'].map(c => (
            <div key={c} className="rounded-xl bg-[#F6F8FB] p-3 text-center">
              <p className="text-xl font-extrabold text-gray-900">{stats[c] || 0}</p>
              <p className="text-[10px] text-gray-500 mt-0.5">{c.replace(' Match', '')}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Audit log */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-soft p-5">
        <h3 className="font-bold text-gray-900 mb-3">Audit Log (most recent 40)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="text-left text-gray-400 border-b border-gray-100">
                <th className="py-2 pr-3">Candidate</th>
                <th className="py-2 pr-3">Shift</th>
                <th className="py-2 pr-3">Score</th>
                <th className="py-2 pr-3">Classification</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">When</th>
              </tr>
            </thead>
            <tbody>
              {recent.map(m => (
                <tr key={m.id} className="border-b border-gray-50">
                  <td className="py-2 pr-3 text-gray-800">{m.candidate_name || '—'}</td>
                  <td className="py-2 pr-3 text-gray-600">{m.position} · {m.facility_name}</td>
                  <td className="py-2 pr-3 font-bold">{m.eligible ? `${m.score}%` : '—'}</td>
                  <td className="py-2 pr-3 text-gray-600">{m.classification}</td>
                  <td className="py-2 pr-3 text-gray-500">{m.status}</td>
                  <td className="py-2 text-gray-400">{m.created_date ? new Date(m.created_date).toLocaleString() : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}