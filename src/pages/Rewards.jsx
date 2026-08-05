import React from 'react';
import { Link } from 'react-router-dom';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
import { Gift, Users, Building2, ShieldCheck, FileText, Info } from 'lucide-react';

export default function Rewards() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="zey-gradient-hero px-4 py-6 text-white">
        <div className="max-w-3xl mx-auto">
          <ZeypointLogo size={28} />
          <h1 className="text-2xl font-bold mt-4">ZEYPOINT Rewards & Referrals</h1>
          <p className="text-sm opacity-90 mt-1">Earn for legitimate staffing participation — completed shifts, training, and verified referrals. Never for patient referrals, reviews, or registration alone.</p>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <h2 className="font-bold text-lg text-gray-900 flex items-center gap-2"><Gift className="w-5 h-5 text-[#0288D1]" /> How rewards work</h2>
          <p className="text-sm text-gray-600 mt-2">Rewards recognize real platform activity: completed and approved shifts, verified training, credential renewal with evidence, and qualified referrals. Every reward requires eligibility verification, fraud screening, applicable tax handling, and payment processor confirmation.</p>
          <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 mt-3">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <p>Rewards are not tax-free. ZEYPOINT tracks tax-review status per award. Terms apply to every offer.</p>
          </div>
        </section>

        <section className="grid md:grid-cols-2 gap-3">
          <Link to="/app/rewards" className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:border-[#0288D1]">
            <Users className="w-6 h-6 text-[#0288D1]" />
            <h3 className="font-bold text-gray-900 mt-2">Caregiver Rewards Center</h3>
            <p className="text-xs text-gray-500 mt-1">Available offers, in-progress rewards, earned credits, referral status, and reward terms.</p>
          </Link>
          <Link to="/facility/credits" className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:border-[#0288D1]">
            <Building2 className="w-6 h-6 text-[#0288D1]" />
            <h3 className="font-bold text-gray-900 mt-2">Facility Credits</h3>
            <p className="text-xs text-gray-500 mt-1">Available facility credits, balance, campaigns, referral progress, and credit history.</p>
          </Link>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <h2 className="font-bold text-lg text-gray-900 flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-[#0288D1]" /> What we never reward</h2>
          <ul className="text-sm text-gray-600 mt-2 space-y-1 list-disc list-inside">
            <li>Referrals of patients, residents, or healthcare-service recipients</li>
            <li>Positive reviews, five-star ratings, or hiding negative feedback</li>
            <li>Registration without completed qualifying work</li>
            <li>Test or fictitious activity</li>
          </ul>
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <h2 className="font-bold text-lg text-gray-900 flex items-center gap-2"><FileText className="w-5 h-5 text-[#0288D1]" /> Referral disclosure</h2>
          <p className="text-sm text-gray-600 mt-2">If a testimonial comes from an incentivized person, ZEYPOINT requires a clear disclosure. Incentivized reviews are not included in public rating averages unless legally reviewed and transparently handled. Ambassadors must always disclose their paid relationship.</p>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link to="/app/refer-caregiver" className="px-4 py-2 rounded-xl bg-[#0288D1] text-white text-sm font-semibold">Refer a Caregiver</Link>
          <Link to="/facility/refer" className="px-4 py-2 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700">Refer a Facility</Link>
          <Link to="/founding-community" className="px-4 py-2 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700">Founding Community</Link>
        </div>
      </main>
    </div>
  );
}