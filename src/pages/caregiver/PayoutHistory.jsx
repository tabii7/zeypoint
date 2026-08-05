import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { ArrowLeft, Wallet, FileText, Download, TrendingUp, Banknote, Calendar } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

export default function PayoutHistory() {
  const navigate = useNavigate();
  const [timesheets, setTimesheets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.entities.Timesheet.filter({ status: { $in: ['completed', 'submitted', 'approved'] } }, '-shift_date', 100)
      .then(setTimesheets)
      .catch(() => setTimesheets([]))
      .finally(() => setLoading(false));
  }, []);

  const paid = timesheets.filter(t => t.status === 'approved');
  const pending = timesheets.filter(t => ['completed', 'submitted'].includes(t.status));

  const totalPaid = paid.reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);
  const totalPending = pending.reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);

  const year = new Date().getFullYear();
  const yearlyEarnings = timesheets.filter(t => t.shift_date && new Date(t.shift_date + 'T00:00:00').getFullYear() === year)
    .reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);

  return (
    <div className="bg-white min-h-screen pb-24">
      <div className="bg-[#0288D1] px-4 pt-4 pb-4">
        <div className="flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><ArrowLeft className="w-5 h-5 text-white" /></button>
          <ZeypointLogo to="/app" size={26} />
          <div className="w-9" />
        </div>
      </div>

      <div className="px-4 pt-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Payout History</h1>
        <p className="text-sm text-gray-500 mb-4">Your earnings history, pending payments, and tax documents.</p>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-gradient-to-br from-[#159447] to-[#1aab50] rounded-2xl p-4 text-white">
            <Wallet className="w-5 h-5 mb-2 opacity-80" />
            <p className="text-xs text-white/70">Total Paid</p>
            <p className="text-2xl font-bold">${totalPaid.toFixed(2)}</p>
          </div>
          <div className="bg-gradient-to-br from-[#0288D1] to-[#4FC3F7] rounded-2xl p-4 text-white">
            <TrendingUp className="w-5 h-5 mb-2 opacity-80" />
            <p className="text-xs text-white/70">Pending Payment</p>
            <p className="text-2xl font-bold">${totalPending.toFixed(2)}</p>
          </div>
        </div>

        <div className="border border-gray-200 rounded-2xl p-4 mb-4 bg-purple-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center"><FileText className="w-5 h-5 text-[#2E1A47]" /></div>
            <div className="flex-1">
              <p className="text-sm font-bold text-[#2E1A47]">{year} Earnings Summary</p>
              <p className="text-xs text-gray-500">Year-to-date: ${yearlyEarnings.toFixed(2)}</p>
            </div>
            <button className="px-3 py-2 rounded-lg bg-[#2E1A47] text-white text-xs font-bold flex items-center gap-1"><Download className="w-3 h-3" /> 1099</button>
          </div>
        </div>

        <h3 className="font-bold text-gray-900 mb-3">Payment History</h3>
        {loading ? (
          <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-16 bg-gray-100 rounded-2xl animate-pulse" />)}</div>
        ) : timesheets.length === 0 ? (
          <div className="border border-gray-200 rounded-2xl p-6 text-center">
            <p className="text-3xl mb-2">💰</p>
            <p className="text-sm font-semibold text-gray-700">No payouts yet</p>
            <p className="text-xs text-gray-400 mt-1">Your payment history will appear here after you complete shifts.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {timesheets.map(t => {
              const isPaid = t.status === 'approved';
              return (
                <div key={t.id} className="flex items-center gap-3 border border-gray-100 rounded-2xl p-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isPaid ? 'bg-green-50' : 'bg-amber-50'}`}>
                    <Banknote className={`w-5 h-5 ${isPaid ? 'text-[#159447]' : 'text-[#29B6F6]'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{t.facility_name || 'Facility'}</p>
                    <p className="text-xs text-gray-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {t.shift_date ? new Date(t.shift_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''} · {(t.hours_worked || 0).toFixed(1)} hrs
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${isPaid ? 'text-[#159447]' : 'text-[#29B6F6]'}`}>${(t.net_pay || t.gross_pay || 0).toFixed(2)}</p>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${isPaid ? 'bg-green-100 text-[#159447]' : 'bg-amber-100 text-[#29B6F6]'}`}>
                      {isPaid ? 'Paid' : 'Pending'}
                    </span>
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