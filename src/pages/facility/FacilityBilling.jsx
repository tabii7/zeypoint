import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { Wallet, Clock, CheckCircle2, AlertCircle } from 'lucide-react';

export default function FacilityBilling() {
  const [facility, setFacility] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);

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
        setShifts([
          { id: 'd1', position: 'CNA', date: '2026-07-15', duration_hours: 8, hourly_rate: 28, bonus: 0, filled: 2, status: 'completed' },
          { id: 'd2', position: 'LPN', date: '2026-07-10', duration_hours: 8, hourly_rate: 35, bonus: 0, filled: 1, status: 'completed' },
        ]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const completed = shifts.filter(s => s.status === 'completed');
  const totalSpend = completed.reduce((sum, s) => sum + ((s.duration_hours * s.hourly_rate + (s.bonus || 0)) * (s.filled || 0)), 0);
  const pending = shifts.filter(s => s.status === 'in_progress' || s.status === 'published');

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-[#172033]">Billing</h1>
        <p className="text-sm text-[#667085]">Track spending and invoices.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-[#E6E8EF] p-4">
          <div className="w-10 h-10 rounded-xl bg-[#159447]/10 flex items-center justify-center mb-3"><CheckCircle2 className="w-5 h-5 text-[#159447]" /></div>
          <p className="text-2xl font-extrabold text-[#172033]">${totalSpend.toFixed(0)}</p>
          <p className="text-xs text-[#667085]">Total spent</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E6E8EF] p-4">
          <div className="w-10 h-10 rounded-xl bg-[#0288D1]/10 flex items-center justify-center mb-3"><AlertCircle className="w-5 h-5 text-[#0288D1]" /></div>
          <p className="text-2xl font-extrabold text-[#172033]">{pending.length}</p>
          <p className="text-xs text-[#667085]">Pending shifts</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E6E8EF] p-4 col-span-2 lg:col-span-1">
          <div className="w-10 h-10 rounded-xl bg-[#2E1A47]/10 flex items-center justify-center mb-3"><Clock className="w-5 h-5 text-[#2E1A47]" /></div>
          <p className="text-2xl font-extrabold text-[#172033]">{completed.length}</p>
          <p className="text-xs text-[#667085]">Completed shifts</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E6E8EF] p-5">
        <h2 className="font-bold text-[#172033] mb-4">Recent Invoices</h2>
        {completed.length === 0 ? (
          <p className="text-sm text-[#667085] py-6 text-center">No completed shifts yet. Invoices will appear here once shifts are finished.</p>
        ) : (
          <div className="space-y-3">
            {completed.map(s => {
              const amount = (s.duration_hours * s.hourly_rate + (s.bonus || 0)) * (s.filled || 0);
              return (
                <div key={s.id} className="flex items-center justify-between p-3 rounded-xl border border-[#E6E8EF]">
                  <div>
                    <p className="font-semibold text-[#172033] text-sm">{s.position} · {s.date}</p>
                    <p className="text-xs text-[#667085]">{s.filled} worker(s) · {s.duration_hours}h @ ${s.hourly_rate}/hr</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#159447]">${amount.toFixed(0)}</p>
                    <span className="text-xs text-[#667085]">Paid</span>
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