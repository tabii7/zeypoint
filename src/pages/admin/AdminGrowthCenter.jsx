import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import { Gift, Users, Flag, Wallet, ShieldCheck, FileText, BarChart3, ClipboardCheck, Building2 } from 'lucide-react';
import { PROGRAM_STATUS_LABELS, LAUNCH_CHECKLIST } from '@/lib/growth';
import AgencyPipeline from '@/components/zeypoint/AgencyPipeline';

const TABS = [
  { key: 'programs', label: 'Programs', icon: Gift },
  { key: 'pipeline', label: 'Agency Pipeline', icon: Building2 },
  { key: 'campaigns', label: 'Campaigns', icon: BarChart3 },
  { key: 'referrals', label: 'Referrals', icon: Users },
  { key: 'budgets', label: 'Budgets', icon: Wallet },
  { key: 'fraud', label: 'Fraud Review', icon: Flag },
  { key: 'consent', label: 'Consent & Unsubscribe', icon: ShieldCheck },
  { key: 'disclosures', label: 'Disclosures', icon: FileText },
];

export default function AdminGrowthCenter() {
  const [tab, setTab] = useState('programs');
  const [programs, setPrograms] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [fraud, setFraud] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [unsub, setUnsub] = useState([]);
  const [disclosures, setDisclosures] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [p, c, b, f, r, u, d] = await Promise.all([
          api.entities.IncentiveProgram.list(),
          api.entities.GrowthCampaign.list(),
          api.entities.IncentiveBudget.list(),
          api.entities.FraudSignal.list(),
          api.entities.IncentiveReview.filter({ status: 'pending' }),
          api.entities.UnsubscribeRecord.list(),
          api.entities.TestimonialDisclosure.list(),
        ]);
        setPrograms(p || []); setCampaigns(c || []); setBudgets(b || []);
        setFraud(f || []); setReviews(r || []); setUnsub(u || []); setDisclosures(d || []);
      } catch {}
      setLoading(false);
    })();
  }, []);

  const pendingReviews = reviews.length;
  const flaggedFraud = fraud.filter(f => f.status === 'flagged' || f.status === 'under_review').length;
  const activePrograms = programs.filter(p => p.status === 'active').length;
  const totalBudget = budgets.reduce((s, b) => s + (b.total_budget || 0), 0);
  const paidBudget = budgets.reduce((s, b) => s + (b.paid || 0), 0);

  return (
    <div>
      <AdminPageHeader title="Growth Center" subtitle="Marketing, referrals, promotions and incentives" />
      <div className="p-4 space-y-4 max-w-6xl">
        {/* KPI strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Kpi label="Active programs" value={activePrograms} />
          <Kpi label="Pending approvals" value={pendingReviews} tone="amber" />
          <Kpi label="Fraud signals" value={flaggedFraud} tone="red" />
          <Kpi label="Budget paid" value={`$${paidBudget.toLocaleString()}`} sub={`of $${totalBudget.toLocaleString()}`} />
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto zey-no-scrollbar pb-1">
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

        {loading ? <p className="text-sm text-gray-400">Loading…</p> : (
          tab === 'programs' ? <ProgramsTab programs={programs} /> :
          tab === 'pipeline' ? <AgencyPipeline /> :
          tab === 'campaigns' ? <ListTab items={campaigns} labelKey="name" subKey="description" statusKey="status" /> :
          tab === 'referrals' ? <p className="text-sm text-gray-400">Referral relationships appear here. Use the Caregiver/Facility referral pages to create them.</p> :
          tab === 'budgets' ? <BudgetsTab budgets={budgets} /> :
          tab === 'fraud' ? <FraudTab items={fraud} /> :
          tab === 'consent' ? <ConsentTab items={unsub} /> :
          <DisclosuresTab items={disclosures} />
        )}
      </div>
    </div>
  );
}

function Kpi({ label, value, sub, tone = 'blue' }) {
  const tones = { blue: 'text-[#0288D1]', amber: 'text-amber-600', red: 'text-red-600' };
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-3 shadow-sm">
      <p className="text-[11px] text-gray-500">{label}</p>
      <p className={`text-xl font-bold ${tones[tone]}`}>{value}</p>
      {sub && <p className="text-[10px] text-gray-400">{sub}</p>}
    </div>
  );
}

function ProgramsTab({ programs }) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-gray-500">All program templates are seeded as Draft. Activation requires the full launch checklist (legal, budget, tax, worker classification, payment processor, terms, fraud rules, consent, disclosure, support, test).</p>
      {programs.map(p => {
        const checklistDone = (p.launch_checklist || []).length;
        const checklistTotal = LAUNCH_CHECKLIST.length;
        const ready = checklistDone >= checklistTotal && p.tax_review_status === 'cleared' && p.legal_review_status === 'cleared' && p.worker_classification_review_status === 'cleared' && p.payment_processor_ready;
        return (
          <div key={p.id} className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-gray-900 text-sm">{p.name}</p>
                <p className="text-[11px] text-gray-400 capitalize">{p.program_type} · {p.category}</p>
              </div>
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${p.status === 'active' ? 'bg-green-50 text-[#159447]' : p.status === 'draft' ? 'bg-gray-100 text-gray-500' : 'bg-amber-50 text-amber-700'}`}>
                {PROGRAM_STATUS_LABELS[p.status] || p.status}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-2">{p.description}</p>
            <div className="flex flex-wrap gap-2 mt-2 text-[10px]">
              <Badge label={`Reward $${p.reward_amount}`} />
              <Badge label={`Budget $${p.program_budget}`} />
              <Badge label={`Tax ${p.tax_review_status}`} tone={p.tax_review_status === 'cleared' ? 'green' : 'amber'} />
              <Badge label={`Legal ${p.legal_review_status}`} tone={p.legal_review_status === 'cleared' ? 'green' : 'amber'} />
              <Badge label={`Class. ${p.worker_classification_review_status}`} tone={p.worker_classification_review_status === 'cleared' ? 'green' : 'amber'} />
              <Badge label={`Processor ${p.payment_processor_ready ? 'ready' : 'not ready'}`} tone={p.payment_processor_ready ? 'green' : 'amber'} />
              <Badge label={`Checklist ${checklistDone}/${checklistTotal}`} tone={ready ? 'green' : 'amber'} />
            </div>
            {p.terms_text && (
              <details className="mt-2"><summary className="text-xs font-semibold text-[#0288D1] cursor-pointer">Terms apply</summary>
                <p className="text-[11px] text-gray-600 mt-1">{p.terms_text}</p>
              </details>
            )}
          </div>
        );
      })}
    </div>
  );
}

function BudgetsTab({ budgets }) {
  if (!budgets.length) return <p className="text-sm text-gray-400">No budgets configured yet. Draft program budgets are placeholders.</p>;
  return (
    <div className="space-y-2">
      {budgets.map(b => (
        <div key={b.id} className="bg-white rounded-2xl border border-gray-200 p-3 shadow-sm">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-gray-900">Program {b.program_id?.slice(-6)}</span>
            <span className="text-xs text-gray-500">{b.fiscal_period || 'Current'}</span>
          </div>
          <div className="grid grid-cols-4 gap-2 mt-2 text-center text-[11px]">
            <Metric label="Total" value={`$${b.total_budget}`} />
            <Metric label="Committed" value={`$${b.committed}`} />
            <Metric label="Paid" value={`$${b.paid}`} />
            <Metric label="Remaining" value={`$${b.remaining}`} />
          </div>
        </div>
      ))}
    </div>
  );
}

function FraudTab({ items }) {
  if (!items.length) return <p className="text-sm text-gray-400">No fraud signals detected.</p>;
  return (
    <div className="space-y-2">
      <p className="text-xs text-gray-500">Final adverse decisions are never made solely by an automated score. Each signal routes to authorized review with reason and appeal.</p>
      {items.map(f => (
        <div key={f.id} className="bg-white rounded-2xl border border-gray-200 p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-900">{f.signal_type}</p>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${f.status === 'cleared' ? 'bg-green-50 text-[#159447]' : f.status === 'confirmed' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700'}`}>{f.status}</span>
          </div>
          <p className="text-xs text-gray-500 mt-1">{f.description}</p>
          <p className="text-[10px] text-gray-400 mt-1">Severity: {f.severity} · Appeal: {f.appeal_status}</p>
        </div>
      ))}
    </div>
  );
}

function ConsentTab({ items }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
      <h3 className="font-bold text-gray-900 text-sm mb-2">Unsubscribe Records</h3>
      {items.length === 0 ? <p className="text-sm text-gray-400">No unsubscribes recorded.</p> :
       items.map(u => (
        <div key={u.id} className="flex items-center justify-between py-2 border-t border-gray-100 first:border-0 text-sm">
          <span className="text-gray-700 capitalize">{u.channel}</span>
          <span className="text-xs text-gray-400">{u.unsubscribed_at ? new Date(u.unsubscribed_at).toLocaleDateString() : ''}</span>
        </div>
      ))}
      <p className="text-[11px] text-gray-500 mt-3">Operational messages (shifts, payments) are separate from marketing and continue after marketing unsubscribe.</p>
    </div>
  );
}

function DisclosuresTab({ items }) {
  if (!items.length) return <p className="text-sm text-gray-400">No testimonial disclosures submitted.</p>;
  return (
    <div className="space-y-2">
      <p className="text-xs text-gray-500">Incentivized testimonials require clear disclosure. Incentivized reviews are not included in public rating averages unless legally reviewed and transparently handled.</p>
      {items.map(d => (
        <div key={d.id} className="bg-white rounded-2xl border border-gray-200 p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-900">{d.was_incentivized ? 'Incentivized' : 'Not incentivized'}</span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">{d.moderation_status}</span>
          </div>
          {d.disclosure_text && <p className="text-xs text-gray-600 mt-1">{d.disclosure_text}</p>}
        </div>
      ))}
    </div>
  );
}

function ListTab({ items, labelKey, subKey, statusKey }) {
  if (!items.length) return <p className="text-sm text-gray-400">No records yet.</p>;
  return (
    <div className="space-y-2">
      {items.map(it => (
        <div key={it.id} className="bg-white rounded-2xl border border-gray-200 p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-900">{it[labelKey]}</p>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">{it[statusKey]}</span>
          </div>
          {it[subKey] && <p className="text-xs text-gray-500 mt-1">{it[subKey]}</p>}
        </div>
      ))}
    </div>
  );
}

function Badge({ label, tone = 'gray' }) {
  const tones = { gray: 'bg-gray-100 text-gray-600', green: 'bg-green-50 text-[#159447]', amber: 'bg-amber-50 text-amber-700' };
  return <span className={`px-2 py-0.5 rounded-full font-semibold ${tones[tone]}`}>{label}</span>;
}

function Metric({ label, value }) {
  return <div><p className="text-gray-400">{label}</p><p className="font-bold text-gray-900">{value}</p></div>;
}