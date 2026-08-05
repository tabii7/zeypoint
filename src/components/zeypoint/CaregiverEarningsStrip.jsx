import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { Wallet, Flame, ShieldCheck, Clock } from 'lucide-react';

const WEEKLY_GOAL_DEFAULT = 800;

function estPay(s) { return s.worker_estimated_pay || Math.round((s.hourly_rate || 0) * (s.duration_hours || 8) * 0.88); }
function startOfWeek(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay()); }
function nextFriday() {
  const d = new Date();
  const add = (5 - d.getDay() + 7) % 7 || 7;
  const f = new Date(d);
  f.setDate(d.getDate() + add);
  f.setHours(0, 0, 0, 0);
  return f;
}

// Earnings & trust snapshot shown on the caregiver home.
export default function CaregiverEarningsStrip({ profile }) {
  const [weekEarnings, setWeekEarnings] = useState(0);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const me = await api.auth.me();
        const [apps, shifts] = await Promise.all([
          api.entities.ShiftApplication.filter({ caregiver_id: me.id }).catch(() => []),
          api.entities.Shift.list('-date', 200).catch(() => []),
        ]);
        const shiftMap = new Map((shifts || []).map(s => [s.id, s]));
        const ws = startOfWeek(new Date());
        const weekKeys = new Set([...Array(7)].map((_, i) => { const d = new Date(ws); d.setDate(d.getDate() + i); return d.toISOString().slice(0, 10); }));
        let weekSum = 0;
        (apps || []).forEach(a => { const sh = shiftMap.get(a.shift_id); if (sh && sh.date && weekKeys.has(sh.date)) weekSum += estPay(sh); });
        if (!alive) return;
        setWeekEarnings(weekSum);
        setStreak(profile?.total_shifts || (apps || []).filter(a => a.application_status === 'assigned').length || 0);
      } catch {}
      finally { if (alive) setLoading(false); }
    })();
    return () => { alive = false; };
  }, [profile]);

  const goal = WEEKLY_GOAL_DEFAULT;
  const pct = Math.min(100, Math.round((weekEarnings / goal) * 100));
  const nf = nextFriday();
  const daysLeft = Math.ceil((nf - new Date(new Date().toDateString())) / 86400000);
  const verified = profile?.verification_status === 'verified';

  return (
    <div className="rounded-2xl p-4 mb-4 text-white relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #2E1A47 0%, #0288D1 100%)' }}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4" />
          <span className="text-xs font-semibold opacity-90">This week's earnings</span>
        </div>
        {verified && (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-white/20 px-2 py-1 rounded-full">
            <ShieldCheck className="w-3 h-3" /> Verified
          </span>
        )}
      </div>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-3xl font-extrabold leading-none">${weekEarnings.toLocaleString('en-US')}</p>
          <p className="text-[11px] opacity-80 mt-1">Goal ${goal} · {pct}% there</p>
        </div>
        <div className="inline-flex items-center gap-1 text-xs font-semibold bg-white/15 px-2.5 py-1.5 rounded-full">
          <Flame className="w-3.5 h-3.5 text-amber-300" /> {streak} shifts
        </div>
      </div>
      <div className="mt-3 h-2 rounded-full bg-white/20 overflow-hidden">
        <div className="h-full bg-white rounded-full transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex items-center justify-between mt-3 text-[11px] opacity-90">
        <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> Next payout in {daysLeft}d</span>
        <Link to="/app/payouts" className="font-semibold underline">Payouts</Link>
      </div>
    </div>
  );
}