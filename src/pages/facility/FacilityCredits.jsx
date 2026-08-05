import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import { useFacility } from '@/components/zeypoint/FacilityProvider';
import { Gift, Wallet, Calendar, ChevronRight, Info } from 'lucide-react';
import { AWARD_STATUS_LABELS, loadFacilityCredits } from '@/lib/growth';

export default function FacilityCredits() {
  const { facility } = useFacility();
  const [data, setData] = useState({ programs: [], awards: [], relationships: [] });
  const [loading, setLoading] = useState(true);

  const orgId = facility?.id || '';

  useEffect(() => {
    if (!orgId) { setLoading(false); return; }
    loadFacilityCredits(orgId).then(d => { setData(d); setLoading(false); }).catch(() => setLoading(false));
  }, [orgId]);

  const activePrograms = data.programs.filter(p => p.status === 'active');
  const creditAwards = data.awards.filter(a => a.status === 'credited' || a.status === 'approved');
  const balance = creditAwards.reduce((s, a) => s + (a.award_amount || 0), 0);
  const history = data.awards;

  return (
    <div>
      <AdminPageHeader title="Facility Credits" subtitle="Promotional credits available to your organization" />
      <div className="p-4 space-y-4 max-w-5xl">
        {/* Balance */}
        <div className="rounded-2xl bg-gradient-to-br from-[#2E1A47] to-[#0288D1] p-5 text-white">
          <p className="text-xs opacity-80">Available credit balance</p>
          <p className="text-3xl font-bold mt-1">${balance.toFixed(2)}</p>
          <p className="text-[10px] mt-3 opacity-70">Terms apply. Credits are promotional service credits applied to eligible billing. They do not reduce caregiver earnings and are not cash.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {/* Available offers */}
          <section className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
            <h3 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-2"><Gift className="w-4 h-4 text-[#0288D1]" /> Available Facility Credits</h3>
            {loading ? <p className="text-sm text-gray-400">Loading…</p> :
             activePrograms.length === 0 ? <p className="text-sm text-gray-400">No active promotions right now.</p> :
             activePrograms.map(p => (
              <div key={p.id} className="py-2 border-t border-gray-100 first:border-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-900">{p.name}</p>
                  <span className="text-sm font-bold text-[#0288D1]">{p.reward_amount} credit</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">{p.description}</p>
                {p.terms_text && (
                  <details className="mt-1"><summary className="text-xs font-semibold text-[#0288D1] cursor-pointer">Terms apply</summary>
                    <p className="text-[11px] text-gray-600 mt-1">{p.terms_text}</p>
                  </details>
                )}
              </div>
            ))}
          </section>

          {/* Credit history */}
          <section className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
            <h3 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-2"><Wallet className="w-4 h-4 text-[#0288D1]" /> Credit History</h3>
            {history.length === 0 ? <p className="text-sm text-gray-400">No credit activity yet.</p> :
             history.map(a => (
              <div key={a.id} className="flex items-center justify-between py-2 border-t border-gray-100 first:border-0">
                <div>
                  <p className="text-sm font-semibold text-gray-900">${a.award_amount}</p>
                  <p className="text-[11px] text-gray-400">{AWARD_STATUS_LABELS[a.status] || a.status}</p>
                </div>
                {a.expires_at && <span className="text-[11px] text-gray-400 flex items-center gap-1"><Calendar className="w-3 h-3" /> {new Date(a.expires_at).toLocaleDateString()}</span>}
              </div>
            ))}
          </section>
        </div>

        {/* Refer a facility */}
        <section className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
          <h3 className="font-bold text-gray-900 text-sm mb-2">Refer a Facility</h3>
          <p className="text-xs text-gray-500">Invite another independent facility. Reward only after it registers, verifies its business, signs agreements, and completes eligible paid shifts. Patient and resident referrals are never rewarded.</p>
          <a href="/facility/refer" className="inline-flex items-center gap-1 mt-3 text-xs font-semibold text-[#0288D1]">Open referral form <ChevronRight className="w-3.5 h-3.5" /></a>
        </section>

        <div className="flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-[#0B3B53]">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <p>Credits never reduce caregiver earnings. Billing application history is tracked in your invoice center.</p>
        </div>
      </div>
    </div>
  );
}