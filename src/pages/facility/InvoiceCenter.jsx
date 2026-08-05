import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { FileText, Download, DollarSign, Clock, CheckCircle2, AlertCircle } from 'lucide-react';

export default function InvoiceCenter() {
  const [facility, setFacility] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('invoices');

  useEffect(() => {
    (async () => {
      try {
        const me = await api.auth.me();
        const facs = await api.entities.Facility.filter({ created_by_id: me.id });
        const myFacility = facs[0] || null;
        setFacility(myFacility);
        if (myFacility) {
          const myShifts = await api.entities.Shift.filter({ facility_id: myFacility.id }, '-date');
          setShifts(myShifts);
        }
      } catch (e) {
        setShifts([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const completed = shifts.filter(s => s.status === 'completed');
  const inProgress = shifts.filter(s => s.status === 'in_progress');
  const open = shifts.filter(s => ['published', 'partially_filled', 'filled'].includes(s.status));

  const invoiceAmount = (s) => (s.facility_estimated_total || (((s.duration_hours || 0) * (s.hourly_rate || 0) + (s.bonus || 0)) * (s.filled || 1)));
  const totalPaid = completed.reduce((sum, s) => sum + invoiceAmount(s), 0);
  const outstanding = inProgress.reduce((sum, s) => sum + invoiceAmount(s), 0);
  const projected = open.reduce((sum, s) => sum + invoiceAmount(s), 0);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172033]">Invoice Center</h1>
          <p className="text-sm text-[#667085]">Review processed invoices, past payments, and outstanding balances.</p>
        </div>
        <button className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-semibold"><Download className="w-4 h-4" /> Statement</button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <BalanceCard icon={<CheckCircle2 className="w-5 h-5 text-[#159447]" />} bg="bg-[#159447]/10" label="Total Paid" value={`$${totalPaid.toFixed(0)}`} />
        <BalanceCard icon={<AlertCircle className="w-5 h-5 text-[#0288D1]" />} bg="bg-[#0288D1]/10" label="Outstanding Balance" value={`$${outstanding.toFixed(0)}`} />
        <BalanceCard icon={<Clock className="w-5 h-5 text-[#2E1A47]" />} bg="bg-[#2E1A47]/10" label="Projected (Open Shifts)" value={`$${projected.toFixed(0)}`} />
      </div>

      <div className="flex gap-2 mb-4">
        {['invoices', 'payments'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold ${tab === t ? 'bg-[#2E1A47] text-white' : 'bg-white border border-[#E6E8EF] text-[#667085]'}`}>
            {t === 'invoices' ? 'Processed Invoices' : 'Past Payments'}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-[#E6E8EF] p-5">
        {loading ? (
          <p className="text-sm text-[#667085] py-6 text-center">Loading...</p>
        ) : tab === 'invoices' ? (
          completed.length === 0 ? (
            <p className="text-sm text-[#667085] py-6 text-center">No processed invoices yet. Invoices generate when shifts are completed.</p>
          ) : (
            <div className="space-y-3">
              {completed.map(s => (
                <div key={s.id} className="flex items-center justify-between p-3 rounded-xl border border-[#E6E8EF]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#2E1A47]/10 flex items-center justify-center"><FileText className="w-5 h-5 text-[#2E1A47]" /></div>
                    <div>
                      <p className="font-semibold text-[#172033] text-sm">INV-{(s.id || '').slice(-6).toUpperCase()}</p>
                      <p className="text-xs text-[#667085]">{s.position} · {s.date} · {s.filled || 1} worker(s)</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#159447]">${invoiceAmount(s).toFixed(0)}</p>
                    <span className="text-xs text-[#159447] font-semibold">Paid</span>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          completed.length === 0 ? (
            <p className="text-sm text-[#667085] py-6 text-center">No past payments yet.</p>
          ) : (
            <div className="space-y-3">
              {completed.map(s => (
                <div key={s.id} className="flex items-center justify-between p-3 rounded-xl border border-[#E6E8EF]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#159447]/10 flex items-center justify-center"><DollarSign className="w-5 h-5 text-[#159447]" /></div>
                    <div>
                      <p className="font-semibold text-[#172033] text-sm">Payment · {s.date}</p>
                      <p className="text-xs text-[#667085]">{s.position} shift</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#159447]">${invoiceAmount(s).toFixed(0)}</p>
                    <span className="text-xs text-[#667085]">Paid on {s.date}</span>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}

function BalanceCard({ icon, bg, label, value }) {
  return (
    <div className="bg-white rounded-2xl border border-[#E6E8EF] p-4">
      <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center mb-3`}>{icon}</div>
      <p className="text-2xl font-extrabold text-[#172033]">{value}</p>
      <p className="text-xs text-[#667085]">{label}</p>
    </div>
  );
}