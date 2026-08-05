import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import MobileHeader from '@/components/zeypoint/MobileHeader';
import { Gift, Clock, CheckCircle2, AlertCircle, Wallet, Calendar, ChevronRight, Info, Flag } from 'lucide-react';
import { buildReferralCode, AWARD_STATUS_LABELS, loadCaregiverRewards } from '@/lib/growth';

const TABS = [
  { key: 'available', label: 'Available', icon: Gift },
  { key: 'in_progress', label: 'In Progress', icon: Clock },
  { key: 'earned', label: 'Earned', icon: CheckCircle2 },
  { key: 'referrals', label: 'Referrals', icon: Wallet },
];

export default function RewardsCenter() {
  const [user, setUser] = useState(null);
  const [data, setData] = useState({ programs: [], progress: [], awards: [], relationships: [], invitations: [] });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('available');

  useEffect(() => {
    api.auth.me().then(async (u) => {
      setUser(u);
      try { setData(await loadCaregiverRewards(u.id)); } catch {}
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const referralCode = user ? buildReferralCode(user.id) : 'ZP-ZEYPT';
  const referralLink = `${window.location.origin}/login?ref=${referralCode}`;

  const activePrograms = data.programs.filter(p => p.status === 'active');
  const inProgress = data.progress.filter(p => p.status === 'in_progress');
  const earned = data.awards.filter(a => ['approved', 'paid', 'credited'].includes(a.status));
  const pendingReview = data.awards.filter(a => a.status === 'pending_review');

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <MobileHeader title="ZEYPOINT Rewards" backTo="/app" />
      <div className="px-4 py-4 space-y-4">
        {/* Reward balance summary */}
        <div className="rounded-2xl bg-gradient-to-br from-[#2E1A47] to-[#0288D1] p-4 text-white">
          <p className="text-xs opacity-80">Earned rewards</p>
          <p className="text-3xl font-bold mt-1">
            ${earned.reduce((s, a) => s + (a.award_amount || 0), 0).toFixed(2)}
          </p>
          <div className="flex items-center gap-4 mt-3 text-xs">
            <span className="opacity-90">{pendingReview.length} pending review</span>
            <span className="opacity-90">{inProgress.length} in progress</span>
          </div>
          <p className="text-[10px] mt-3 opacity-70">Terms apply. Rewards are subject to eligibility verification, fraud screening, tax handling, and payment processor confirmation. Not tax-free.</p>
        </div>

        {/* Referral quick card */}
        <Link to="/app/refer-caregiver" className="block bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center"><Wallet className="w-5 h-5 text-[#0288D1]" /></div>
            <div className="flex-1">
              <p className="font-bold text-gray-900 text-sm">Refer a Caregiver</p>
              <p className="text-xs text-gray-500">Share your code and track milestones</p>
            </div>
            <div className="px-2 py-1 rounded-lg bg-gray-100 text-xs font-mono font-bold text-[#2E1A47]">{referralCode}</div>
          </div>
        </Link>

        {/* Tax notice */}
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <p>Reward values may be taxable. ZEYPOINT tracks tax-review status per award and does not represent rewards as tax-free. Consult a tax advisor.</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto zey-no-scrollbar">
          {TABS.map(t => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${active ? 'bg-[#2E1A47] text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="text-center py-10 text-sm text-gray-400">Loading rewards…</div>
        ) : tab === 'available' ? (
          <ProgramList programs={activePrograms} emptyLabel="No active offers right now. Check back soon." />
        ) : tab === 'in_progress' ? (
          <ProgressList items={inProgress} programs={data.programs} />
        ) : tab === 'earned' ? (
          <AwardList awards={earned} />
        ) : (
          <ReferralList relationships={data.relationships} invitations={data.invitations} />
        )}

        <Link to="/app/rewards/report" className="flex items-center gap-2 text-xs text-[#0288D1] font-semibold pt-2">
          <Flag className="w-3.5 h-3.5" /> Report a problem with a reward
        </Link>
      </div>
    </div>
  );
}

function ProgramList({ programs, emptyLabel }) {
  if (!programs.length) return <Empty label={emptyLabel} />;
  return (
    <div className="space-y-3">
      {programs.map(p => (
        <div key={p.id} className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="font-bold text-gray-900 text-sm">{p.name}</p>
            <span className="text-sm font-bold text-[#0288D1]">{p.reward_type === 'cash' ? `$${p.reward_amount}` : `${p.reward_amount} ${p.reward_type === 'service_credit' ? 'credit' : ''}`}</span>
          </div>
          <p className="text-xs text-gray-500 mt-1">{p.description}</p>
          {p.terms_text && (
            <details className="mt-2">
              <summary className="text-xs font-semibold text-[#0288D1] cursor-pointer">Terms apply</summary>
              <p className="text-[11px] text-gray-600 mt-1">{p.terms_text}</p>
            </details>
          )}
        </div>
      ))}
    </div>
  );
}

function ProgressList({ items, programs }) {
  if (!items.length) return <Empty label="No rewards in progress yet." />;
  return (
    <div className="space-y-3">
      {items.map(pr => {
        const prog = programs.find(p => p.id === pr.program_id);
        const pct = pr.target_count ? Math.min(100, Math.round((pr.progress_count / pr.target_count) * 100)) : 0;
        return (
          <div key={pr.id} className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
            <p className="font-bold text-gray-900 text-sm">{prog?.name || 'Reward'}</p>
            <div className="flex items-center justify-between text-xs text-gray-500 mt-1">
              <span>{pr.progress_count} / {pr.target_count} qualifying</span>
              <span>{pct}%</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-[#0288D1] rounded-full" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function AwardList({ awards }) {
  if (!awards.length) return <Empty label="No earned rewards yet." />;
  return (
    <div className="space-y-3">
      {awards.map(a => (
        <div key={a.id} className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-gray-900">{a.award_type === 'cash' ? 'Cash reward' : 'Service credit'}</span>
            <span className="text-sm font-bold text-[#159447]">${a.award_amount}</span>
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs">
            <span className={`px-2 py-0.5 rounded-full font-semibold ${a.status === 'paid' || a.status === 'credited' ? 'bg-green-50 text-[#159447]' : 'bg-amber-50 text-amber-700'}`}>
              {AWARD_STATUS_LABELS[a.status] || a.status}
            </span>
            {a.expires_at && <span className="text-gray-400 flex items-center gap-1"><Calendar className="w-3 h-3" /> Exp {new Date(a.expires_at).toLocaleDateString()}</span>}
          </div>
          <p className="text-[10px] text-gray-400 mt-2">Tax review: {a.tax_review_status}. Fraud screening: {a.fraud_screening_status}.</p>
        </div>
      ))}
    </div>
  );
}

function ReferralList({ relationships, invitations }) {
  if (!invitations.length && !relationships.length) return <Empty label="No referrals yet. Share your code to start." />;
  return (
    <div className="space-y-3">
      {invitations.map(inv => (
        <div key={inv.id} className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
          <p className="text-sm font-semibold text-gray-900">{inv.referred_email || 'Invitation'}</p>
          <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#0288D1] capitalize">{inv.status}</span>
        </div>
      ))}
    </div>
  );
}

function Empty({ label }) {
  return <div className="text-center py-8 text-sm text-gray-400">{label}</div>;
}