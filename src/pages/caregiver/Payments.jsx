import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { ArrowLeft, Plus, CreditCard, Banknote, TrendingUp, Wallet, Check } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

export default function Payments() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('Earnings');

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
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Payments & Earnings</h1>
        <p className="text-sm text-gray-500 mb-4">Manage your payment methods and track earnings.</p>

        <div className="flex bg-gray-100 rounded-full p-1 mb-4">
          {['Earnings', 'Payment Methods'].map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 text-sm font-semibold rounded-full transition-colors ${tab === t ? 'bg-[#2E1A47] text-white' : 'text-gray-500'}`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === 'Earnings' ? <EarningsTab /> : <PaymentMethodsTab />}
      </div>
    </div>
  );
}

function EarningsTab() {
  const [timesheets, setTimesheets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.entities.Timesheet.filter({ status: { $in: ['completed', 'submitted', 'approved'] } }, '-shift_date', 50)
      .then(setTimesheets)
      .catch(() => setTimesheets([]))
      .finally(() => setLoading(false));
  }, []);

  const approved = timesheets.filter(t => t.status === 'approved');
  const pending = timesheets.filter(t => ['completed', 'submitted'].includes(t.status));

  const availableBalance = approved.reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);
  const pendingEarnings = pending.reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);

  const now = new Date();
  const weekStart = new Date(now); weekStart.setDate(now.getDate() - now.getDay());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const thisWeek = timesheets.filter(t => t.shift_date && new Date(t.shift_date + 'T00:00:00') >= weekStart).reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);
  const thisMonth = timesheets.filter(t => t.shift_date && new Date(t.shift_date + 'T00:00:00') >= monthStart).reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);
  const total = timesheets.reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-gradient-to-br from-[#2E1A47] to-[#5A2AA8] rounded-2xl p-4 text-white">
          <Wallet className="w-5 h-5 mb-2 opacity-80" />
          <p className="text-xs text-white/70">Available Balance</p>
          <p className="text-2xl font-bold">${availableBalance.toFixed(2)}</p>
          <button className="mt-3 w-full py-2 bg-white text-[#2E1A47] text-xs font-bold rounded-lg">Withdraw</button>
        </div>
        <div className="bg-gradient-to-br from-[#0288D1] to-[#4FC3F7] rounded-2xl p-4 text-white">
          <TrendingUp className="w-5 h-5 mb-2 opacity-80" />
          <p className="text-xs text-white/70">Pending Earnings</p>
          <p className="text-2xl font-bold">${pendingEarnings.toFixed(2)}</p>
          <button className="mt-3 w-full py-2 bg-white/20 text-white text-xs font-bold rounded-lg">In Review</button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4">
        <MiniStat label="This Week" value={`$${thisWeek.toFixed(0)}`} icon="📅" bg="bg-purple-50" />
        <MiniStat label="This Month" value={`$${thisMonth.toFixed(0)}`} icon="⏰" bg="bg-blue-50" />
        <MiniStat label="Total" value={`$${total.toFixed(0)}`} icon="💰" bg="bg-green-50" />
      </div>

      <h3 className="font-bold text-gray-900 mb-3">Earnings History</h3>
      {loading ? (
        <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-16 bg-gray-100 rounded-2xl animate-pulse" />)}</div>
      ) : timesheets.length === 0 ? (
        <div className="border border-gray-200 rounded-2xl p-6 text-center">
          <p className="text-3xl mb-2">💰</p>
          <p className="text-sm font-semibold text-gray-700">No earnings yet</p>
          <p className="text-xs text-gray-400 mt-1">Complete shifts to start earning.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {timesheets.map(t => (
            <div key={t.id} className="flex items-center gap-3 border border-gray-100 rounded-2xl p-3">
              <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center shrink-0">
                <Banknote className="w-5 h-5 text-[#159447]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{t.facility_name || 'Facility'}</p>
                <p className="text-xs text-gray-400">
                  {t.shift_date ? new Date(t.shift_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''} · {(t.hours_worked || 0).toFixed(1)} hrs
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-[#159447]">${(t.net_pay || t.gross_pay || 0).toFixed(2)}</p>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  t.status === 'approved' ? 'bg-green-100 text-[#159447]' :
                  t.status === 'submitted' ? 'bg-blue-100 text-[#0288D1]' : 'bg-gray-100 text-gray-500'
                }`}>
                  {t.status === 'approved' ? 'Paid' : t.status === 'submitted' ? 'Submitted' : 'Pending'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PaymentMethodsTab() {
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-gray-900">Your Payment Methods</h3>
        <button className="flex items-center gap-1 text-xs font-semibold text-[#0288D1]">
          <Plus className="w-3.5 h-3.5" /> Add New
        </button>
      </div>
      <div className="space-y-3 mb-4">
        {PAYMENT_METHODS.map(pm => (
          <div key={pm.id} className="border border-gray-200 rounded-2xl p-4 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5 text-[#2E1A47]" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm text-gray-900">{pm.type}</p>
              <p className="text-xs text-gray-400">•••• •••• •••• {pm.last4}</p>
              <p className="text-[10px] text-gray-400">{pm.holder}</p>
            </div>
            {pm.default && (
              <span className="text-[10px] bg-green-100 text-[#159447] font-bold px-2 py-1 rounded-full">Default</span>
            )}
          </div>
        ))}
      </div>

      <h3 className="font-bold text-gray-900 mb-2">Payout Schedule</h3>
      <div className="border border-gray-200 rounded-2xl p-4 bg-purple-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center">⏰</div>
          <div>
            <p className="text-sm font-bold text-[#2E1A47]">Weekly Payouts</p>
            <p className="text-xs text-gray-500">Funds are transferred every Friday.</p>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-purple-200/50 flex items-center gap-2">
          <Check className="w-4 h-4 text-[#159447]" />
          <span className="text-xs text-gray-600">Next payout: Friday, Jul 25, 2026</span>
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, icon, bg }) {
  return (
    <div className={`${bg} rounded-xl p-2.5 text-center`}>
      <div className="text-base">{icon}</div>
      <p className="text-sm font-bold text-gray-900">{value}</p>
      <p className="text-[9px] text-gray-500">{label}</p>
    </div>
  );
}



const PAYMENT_METHODS = [
  { id: 1, type: 'Visa Debit Card', last4: '4521', holder: 'Jane Doe', default: true },
  { id: 2, type: 'Bank Account', last4: '8830', holder: 'Chase Bank', default: false },
];