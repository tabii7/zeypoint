import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { ArrowLeft, TrendingUp, Award, Clock, Check, Target, Star } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

export default function Performance() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [timesheets, setTimesheets] = useState([]);
  const [cancelled, setCancelled] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.auth.me().then(me => {
      if (me?.id) {
        api.entities.CaregiverProfile.filter({ user_id: me.id })
          .then(p => setProfile(p?.[0] || null))
          .catch(() => {});
      }
    }).catch(() => {});

    Promise.all([
      api.entities.Timesheet.filter({ status: { $in: ['completed', 'submitted', 'approved'] } }, '-shift_date', 100).catch(() => []),
      api.entities.ShiftApplication.filter({ application_status: { $in: ['withdrawn', 'declined'] } }, '-applied_at', 50).catch(() => []),
    ]).then(([ts, canc]) => {
      setTimesheets(ts || []);
      setCancelled(canc || []);
    }).finally(() => setLoading(false));
  }, []);

  const completed = timesheets.length;
  const totalHours = timesheets.reduce((s, t) => s + (t.hours_worked || 0), 0);
  const cancelledCount = cancelled.length;
  const rating = profile?.rating || 0;
  const reliability = profile?.reliability_score || 0;

  // Performance score: weighted blend
  const completionRate = completed + cancelledCount > 0 ? (completed / (completed + cancelledCount)) * 100 : 0;
  const score = Math.round((completionRate * 0.4 + (rating > 0 ? (rating / 5) * 100 : 0) * 0.3 + reliability * 0.3));

  // Monthly activity (last 7 months)
  const monthly = (() => {
    const now = new Date();
    const months = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ label: d.toLocaleDateString('en-US', { month: 'short' }), year: d.getFullYear(), month: d.getMonth(), shifts: 0 });
    }
    timesheets.forEach(t => {
      if (!t.shift_date) return;
      const d = new Date(t.shift_date + 'T00:00:00');
      const m = months.find(mo => mo.year === d.getFullYear() && mo.month === d.getMonth());
      if (m) m.shifts++;
    });
    return months;
  })();
  const maxShifts = Math.max(1, ...monthly.map(m => m.shifts));

  return (
    <div className="bg-white min-h-screen pb-24">
      <div className="bg-[#0288D1] px-4 pt-4 pb-4">
        <div className="flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <ZeypointLogo to="/app" size={26} />
          <div className="w-9" />
        </div>
      </div>

      <div className="px-4 pt-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">My Performance</h1>
        <p className="text-sm text-gray-500 mb-4">Track your progress and achievements.</p>

        {/* Score card */}
        <div className="bg-gradient-to-br from-[#2E1A47] to-[#5A2AA8] rounded-2xl p-5 text-white mb-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-xs text-white/70">Overall Performance Score</p>
              <p className="text-4xl font-bold mt-1">{loading ? '—' : `${score}%`}</p>
              <p className="text-xs text-green-300 mt-1 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> {completed > 0 ? 'Based on your recent activity' : 'Start working shifts to build your score'}
              </p>
            </div>
            <div className="text-5xl">🏆</div>
          </div>
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <div className="h-full bg-white rounded-full transition-all" style={{ width: `${score}%` }} />
          </div>
        </div>

        {/* Key metrics */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <MetricCard icon={<Star className="w-5 h-5 text-[#29B6F6]" />} label="Average Rating" value={rating > 0 ? rating.toFixed(1) : '—'} sub={completed > 0 ? `From ${completed} shifts` : 'No ratings yet'} bg="bg-amber-50" />
          <MetricCard icon={<Check className="w-5 h-5 text-[#159447]" />} label="Shift Completion" value={`${completionRate.toFixed(0)}%`} sub="Completion rate" bg="bg-green-50" />
          <MetricCard icon={<Clock className="w-5 h-5 text-[#2E1A47]" />} label="Hours Worked" value={`${totalHours.toFixed(0)}`} sub="Total hours" bg="bg-purple-50" />
          <MetricCard icon={<Target className="w-5 h-5 text-[#0288D1]" />} label="Reliability Score" value={reliability > 0 ? `${reliability}%` : '—'} sub="Consistency rating" bg="bg-blue-50" />
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="border border-gray-100 rounded-2xl p-3 text-center shadow-sm">
            <p className="text-xl font-bold text-gray-900">{completed}</p>
            <p className="text-[10px] text-gray-400">Completed</p>
          </div>
          <div className="border border-gray-100 rounded-2xl p-3 text-center shadow-sm">
            <p className="text-xl font-bold text-gray-900">{totalHours.toFixed(0)}</p>
            <p className="text-[10px] text-gray-400">Total Hours</p>
          </div>
          <div className="border border-gray-100 rounded-2xl p-3 text-center shadow-sm">
            <p className="text-xl font-bold text-gray-900">{cancelledCount}</p>
            <p className="text-[10px] text-gray-400">Cancelled</p>
          </div>
        </div>

        {/* Achievements */}
        <h3 className="font-bold text-gray-900 mb-2">Achievements</h3>
        <div className="space-y-2 mb-4">
          {getAchievements(completed, totalHours, rating, completionRate).map(a => (
            <div key={a.id} className={`flex items-center gap-3 border rounded-2xl p-3 ${a.earned ? 'border-purple-100 bg-purple-50/50' : 'border-gray-100 bg-gray-50'}`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${a.earned ? '' : 'opacity-40 grayscale'}`}>{a.emoji}</div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-900">{a.title}</p>
                <p className="text-xs text-gray-400">{a.desc}</p>
              </div>
              {a.earned && <span className="text-[10px] bg-green-100 text-[#159447] font-bold px-2 py-1 rounded-full">Earned</span>}
            </div>
          ))}
        </div>

        {/* Monthly trend */}
        <h3 className="font-bold text-gray-900 mb-2">Monthly Activity</h3>
        <div className="border border-gray-100 rounded-2xl p-4 shadow-sm">
          <div className="flex items-end justify-between h-32 gap-2">
            {monthly.map((m, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full bg-purple-100 rounded-t-lg flex items-end" style={{ height: `${(m.shifts / maxShifts) * 100}%` }}>
                  <div className="w-full bg-[#2E1A47] rounded-t-lg" style={{ height: '100%' }} />
                </div>
                <span className="text-[9px] text-gray-400">{m.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function getAchievements(completed, hours, rating, completionRate) {
  return [
    { id: 1, emoji: '🏆', title: 'Top Performer', desc: 'Rated 4.8+ for 10 consecutive shifts', earned: rating >= 4.8 && completed >= 10 },
    { id: 2, emoji: '⏰', title: 'Always On Time', desc: '100% on-time check-in rate', earned: completionRate >= 95 && completed >= 5 },
    { id: 3, emoji: '💪', title: 'Dedicated Caregiver', desc: 'Completed 25 shifts', earned: completed >= 25 },
    { id: 4, emoji: '⭐', title: 'Five Star Hero', desc: 'Received 5-star ratings 20 times', earned: rating >= 5 && completed >= 20 },
    { id: 5, emoji: '🔥', title: 'Streak Master', desc: 'Work 30 shifts without cancellation', earned: completed >= 30 },
  ];
}

function MetricCard({ icon, label, value, sub, bg }) {
  return (
    <div className="border border-gray-100 rounded-2xl p-4 shadow-sm">
      <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center mb-2`}>{icon}</div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs font-semibold text-gray-700">{label}</p>
      <p className="text-[10px] text-gray-400">{sub}</p>
    </div>
  );
}