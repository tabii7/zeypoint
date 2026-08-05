import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { UserPlus, HelpCircle, CheckCircle2, Shield, Clock, AlertCircle, Ban, RotateCcw, MoreHorizontal } from 'lucide-react';
import { statusMeta, syncLegacyStatus } from '@/lib/onboardingStatus';
import { writeAudit } from '@/lib/audit';

const INDIGO = '#6366f1';
const GREEN = '#22c55e';
const AMBER = '#f59e0b';
const RED = '#ef4444';
const ORANGE = '#0288D1';

const FILTERS = ['submitted', 'under_review', 'more_info_required', 'approved', 'rejected', 'suspended', 'all'];

export default function CaregiverOnboarding() {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('submitted');

  useEffect(() => {
    api.entities.CaregiverProfile.list('-created_date')
      .then((list) => setProfiles(list || []))
      .catch(() => setProfiles([]))
      .finally(() => setLoading(false));
  }, []);

  const counts = {
    submitted: profiles.filter((p) => p.onboarding_status === 'submitted').length,
    under_review: profiles.filter((p) => p.onboarding_status === 'under_review').length,
    more_info_required: profiles.filter((p) => p.onboarding_status === 'more_info_required').length,
    approved: profiles.filter((p) => p.onboarding_status === 'approved').length,
    rejected: profiles.filter((p) => p.onboarding_status === 'rejected').length,
    suspended: profiles.filter((p) => p.onboarding_status === 'suspended').length,
  };

  const visible = profiles.filter((p) => filter === 'all' || p.onboarding_status === filter || (!p.onboarding_status && filter === 'submitted'));

  async function act(p, onboardingStatus, opts = {}) {
    const sync = syncLegacyStatus(onboardingStatus);
    const before = { onboarding_status: p.onboarding_status, verification_status: p.verification_status, active: p.active };
    const update = {
      onboarding_status: onboardingStatus,
      verification_status: sync.verification_status,
      active: sync.active,
    };
    if (onboardingStatus === 'more_info_required') update.more_info_notes = opts.reason || '';
    if (onboardingStatus === 'rejected') update.rejection_reason = opts.reason || '';
    if (onboardingStatus === 'suspended') update.suspended_reason = opts.reason || '';
    if (onboardingStatus === 'approved') update.onboarding_completed_at = new Date().toISOString();
    try {
      await api.entities.CaregiverProfile.update(p.id, update);
      await writeAudit({ action: `professional_${onboardingStatus}`, entityType: 'CaregiverProfile', entityId: p.id, before, after: update, reason: opts.reason || '' });
      setProfiles((prev) => prev.map((x) => (x.id === p.id ? { ...x, ...update } : x)));
    } catch (e) {
      alert('Could not update: ' + (e?.message || 'error'));
    }
  }

  function promptAndAct(p, status, label) {
    const reason = window.prompt(`${label} — add a note (optional):`);
    if (reason === null) return;
    act(p, status, { reason });
  }

  const stats = [
    { label: 'Submitted', value: counts.submitted, color: INDIGO, icon: UserPlus },
    { label: 'Under Review', value: counts.under_review, color: AMBER, icon: Clock },
    { label: 'More Info', value: counts.more_info_required, color: ORANGE, icon: AlertCircle },
    { label: 'Approved', value: counts.approved, color: GREEN, icon: CheckCircle2 },
    { label: 'Suspended/Rejected', value: counts.suspended + counts.rejected, color: RED, icon: Shield },
  ];

  return (
    <div>
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Professional Approvals</h1>
          <p className="text-xs text-gray-500">Review and approve healthcare professionals before they can work shifts</p>
        </div>
        <button onClick={async () => {
          const email = window.prompt('Invite a professional by email:');
          if (!email) return;
          try { await api.users.inviteUser(email, 'user'); alert('Invitation sent to ' + email); }
          catch (e) { alert('Could not invite: ' + (e?.message || 'error')); }
        }} className="flex items-center gap-2 bg-[#6366f1] text-white text-sm font-semibold px-4 py-2 rounded-lg">
          <UserPlus className="w-4 h-4" /> Invite Professional
        </button>
      </div>

      <div className="p-6 space-y-5">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
              <div className="flex items-center gap-3 mb-1">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${s.color}15` }}>
                  <s.icon className="w-5 h-5" style={{ color: s.color }} />
                </div>
                <p className="text-xl font-bold text-gray-900">{loading ? '—' : s.value}</p>
              </div>
              <p className="text-[11px] text-gray-400 font-medium">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize whitespace-nowrap ${filter === f ? 'bg-[#6366f1] text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
              {f.replace(/_/g, ' ')} {f !== 'all' && counts[f] != null && <span className="opacity-70">({counts[f]})</span>}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <p className="p-8 text-center text-sm text-gray-400">Loading…</p>
          ) : visible.length === 0 ? (
            <div className="p-12 text-center">
              <HelpCircle className="w-8 h-8 text-gray-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-gray-700">No applications in this stage</p>
              <p className="text-xs text-gray-400 mt-1">When a professional submits their onboarding, they appear here for review.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">Professional</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">Profession</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">License</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">Status</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((p) => {
                    const sm = statusMeta(p.onboarding_status || 'draft');
                    return (
                      <tr key={p.id} className="border-b border-gray-50 last:border-0">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white text-[10px] font-bold">{p.first_name?.[0] || '?'}</div>
                            <div>
                              <p className="font-medium text-gray-900">{p.first_name} {p.last_name}</p>
                              <p className="text-[11px] text-gray-400">{p.created_date ? new Date(p.created_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-gray-600">{p.profession || '—'}</td>
                        <td className="py-3 px-4 text-gray-600">{p.license_number ? `${p.license_number} (${p.license_state || '—'})` : '—'}</td>
                        <td className="py-3 px-4"><span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${sm.bg} ${sm.text}`}>{sm.label}</span></td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {p.onboarding_status === 'submitted' && (
                              <button onClick={() => act(p, 'under_review')} className="px-2 py-1 rounded-md bg-amber-100 text-amber-700 text-[10px] font-semibold hover:bg-amber-200">Start review</button>
                            )}
                            {(p.onboarding_status === 'under_review' || p.onboarding_status === 'more_info_required') && (
                              <button onClick={() => act(p, 'approved')} className="px-2 py-1 rounded-md bg-green-100 text-green-700 text-[10px] font-semibold hover:bg-green-200">Approve</button>
                            )}
                            {p.onboarding_status !== 'approved' && p.onboarding_status !== 'rejected' && p.onboarding_status !== 'suspended' && (
                              <button onClick={() => promptAndAct(p, 'more_info_required', 'Request more info')} className="px-2 py-1 rounded-md bg-orange-100 text-orange-700 text-[10px] font-semibold hover:bg-orange-200">More info</button>
                            )}
                            {p.onboarding_status !== 'rejected' && p.onboarding_status !== 'suspended' && (
                              <button onClick={() => promptAndAct(p, 'rejected', 'Reject')} className="px-2 py-1 rounded-md bg-red-100 text-red-700 text-[10px] font-semibold hover:bg-red-200">Reject</button>
                            )}
                            {p.onboarding_status === 'approved' && (
                              <button onClick={() => promptAndAct(p, 'suspended', 'Suspend')} className="px-2 py-1 rounded-md bg-red-100 text-red-700 text-[10px] font-semibold hover:bg-red-200"><Ban className="w-3 h-3 inline" /> Suspend</button>
                            )}
                            {(p.onboarding_status === 'suspended' || p.onboarding_status === 'rejected') && (
                              <button onClick={() => act(p, 'under_review')} className="px-2 py-1 rounded-md bg-blue-100 text-blue-700 text-[10px] font-semibold hover:bg-blue-200"><RotateCcw className="w-3 h-3 inline" /> Reinstate</button>
                            )}
                            {p.onboarding_status === 'approved' && <span className="text-[10px] text-green-600 font-semibold">Active</span>}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <p className="text-[11px] text-gray-400">Every approval, rejection, suspension, or more-info request is recorded in the audit log with the admin, timestamp, and reason.</p>
      </div>
    </div>
  );
}