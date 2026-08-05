import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { ArrowLeft, Wallet, TrendingUp, Banknote, Clock, ChevronRight, Calendar } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

const NAVY = '#2E1A47';
const BLUE = '#0288D1';

function money(n) { return `$${(n || 0).toFixed(2)}`; }

export default function PayoutDashboard() {
  const navigate = useNavigate();
  const [timesheets, setTimesheets] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.entities.Timesheet.filter({ status: { $in: ['completed', 'submitted', 'approved'] } }, '-shift_date', 100).catch(() => []),
      api.entities.ShiftApplication.filter({ application_status: 'assigned' }, '-applied_at', 30).catch(() => []),
    ]).then(([ts, apps]) => {
      setTimesheets(ts || []);
      // A shift appears at most once — dedupe by shift id.
      const seen = new Set();
      setAssignments((apps || []).filter(a => {
        const k = a.shift_id || a.id;
        if (seen.has(k)) return false; seen.add(k); return true;
      }));
    }).finally(() => setLoading(false));
  }, []);

  const paid = timesheets.filter(t => t.status === 'approved');
  const pendingPay = timesheets.filter(t => ['completed', 'submitted'].includes(t.status));
  const totalPaid = paid.reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);
  const pendingEarnings = pendingPay.reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);
  const lifetime = timesheets.reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const thisMonth = timesheets
    .filter(t => t.shift_date && new Date(t.shift_date + 'T00:00:00') >= monthStart)
    .reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);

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
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Payout Dashboard</h1>
        <p className="text-sm text-gray-500 mb-4">Track processed payments, pending shifts, and your earnings history.</p>

        {/* Summary cards */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="bg-gradient-to-br from-[#159447] to-[#1aab50] rounded-2xl p-4 text-white">
            <Wallet className="w-5 h-5 mb-2 opacity-80" />
            <p className="text-xs text-white/70">Processed (Paid)</p>
            <p className="text-2xl font-bold">{money(totalPaid)}</p>
            <p className="text-[10px] text-white/60 mt-1">{paid.length} payment{paid.length !== 1 ? 's' : ''}</p>
          </div>
          <div className="bg-gradient-to-br from-[#0288D1] to-[#4FC3F7] rounded-2xl p-4 text-white">
            <TrendingUp className="w-5 h-5 mb-2 opacity-80" />
            <p className="text-xs text-white/70">Pending Earnings</p>
            <p className="text-2xl font-bold">{money(pendingEarnings)}</p>
            <p className="text-[10px] text-white/60 mt-1">{pendingPay.length} in review</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="border border-gray-200 rounded-2xl p-4">
            <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center mb-2"><Banknote className="w-5 h-5" style={{ color: NAVY }} /></div>
            <p className="text-xs text-gray-400">Lifetime Earnings</p>
            <p className="text-xl font-bold text-gray-900">{money(lifetime)}</p>
          </div>
          <div className="border border-gray-200 rounded-2xl p-4">
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center mb-2"><Calendar className="w-5 h-5" style={{ color: BLUE }} /></div>
            <p className="text-xs text-gray-400">This Month</p>
            <p className="text-xl font-bold text-gray-900">{money(thisMonth)}</p>
          </div>
        </div>

        {/* Pending shifts */}
        <SectionHeader title="Pending Shifts" count={assignments.length} />
        {loading ? (
          <Skeleton rows={2} />
        ) : assignments.length === 0 ? (
          <Empty icon="📋" title="No pending shifts" sub="Assigned shifts awaiting work will appear here." />
        ) : (
          <div className="space-y-2 mb-4">
            {assignments.map(a => (
              <div key={a.id} className="flex items-center gap-3 border border-gray-100 rounded-2xl p-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0"><Clock className="w-5 h-5 text-[#29B6F6]" /></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{a.facility_name || 'Facility'}</p>
                  <p className="text-xs text-gray-400">{a.position} {a.shift_date ? `· ${new Date(a.shift_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : ''}</p>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-[#29B6F6]">Scheduled</span>
              </div>
            ))}
          </div>
        )}

        {/* Earnings history */}
        <SectionHeader title="Earnings History" count={timesheets.length} />
        {loading ? (
          <Skeleton rows={3} />
        ) : timesheets.length === 0 ? (
          <Empty icon="💰" title="No earnings yet" sub="Complete shifts to start building your history." />
        ) : (
          <div className="space-y-2 mb-4">
            {timesheets.map(t => {
              const isPaid = t.status === 'approved';
              return (
                <div key={t.id} className="flex items-center gap-3 border border-gray-100 rounded-2xl p-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isPaid ? 'bg-green-50' : 'bg-amber-50'}`}>
                    <Banknote className={`w-5 h-5 ${isPaid ? 'text-[#159447]' : 'text-[#29B6F6]'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{t.facility_name || 'Facility'}</p>
                    <p className="text-xs text-gray-400">
                      {t.shift_date ? new Date(t.shift_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''} · {(t.hours_worked || 0).toFixed(1)} hrs
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${isPaid ? 'text-[#159447]' : 'text-[#29B6F6]'}`}>{money(t.net_pay || t.gross_pay || 0)}</p>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${isPaid ? 'bg-green-100 text-[#159447]' : 'bg-amber-100 text-[#29B6F6]'}`}>
                      {isPaid ? 'Paid' : 'Pending'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button onClick={() => navigate('/app/profile/payments')} className="w-full flex items-center justify-center gap-1 py-3 text-sm font-semibold text-[#0288D1]">
          Payment methods & payout settings <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function SectionHeader({ title, count }) {
  return (
    <div className="flex items-center justify-between mb-2 mt-4">
      <h3 className="font-bold text-gray-900">{title}</h3>
      <span className="text-xs font-semibold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{count}</span>
    </div>
  );
}

function Skeleton({ rows = 3 }) {
  return <div className="space-y-2">{Array.from({ length: rows }).map((_, i) => <div key={i} className="h-16 bg-gray-100 rounded-2xl animate-pulse" />)}</div>;
}

function Empty({ icon, title, sub }) {
  return (
    <div className="border border-gray-200 rounded-2xl p-6 text-center mb-4">
      <p className="text-3xl mb-2">{icon}</p>
      <p className="text-sm font-semibold text-gray-700">{title}</p>
      <p className="text-xs text-gray-400 mt-1">{sub}</p>
    </div>
  );
}