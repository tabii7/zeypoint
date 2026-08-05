import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { Building2, ShieldCheck, ShieldAlert, Check, X, Search, Clock, Ban, RotateCcw } from 'lucide-react';
import { statusMeta, syncLegacyStatus } from '@/lib/onboardingStatus';
import { writeAudit } from '@/lib/audit';

const FILTERS = ['submitted', 'under_review', 'more_info_required', 'approved', 'rejected', 'suspended', 'all'];

// Facility approval lifecycle. A facility must be approved before posting
// shifts or viewing private professional information.
export default function FacilityCompliance() {
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('submitted');

  useEffect(() => {
    api.entities.Facility.list('-created_date')
      .then(setFacilities)
      .catch(() => setFacilities([]))
      .finally(() => setLoading(false));
  }, []);

  async function act(f, onboardingStatus, opts = {}) {
    const sync = syncLegacyStatus(onboardingStatus);
    const before = { onboarding_status: f.onboarding_status, status: f.status, verified: f.verified };
    const update = {
      onboarding_status: onboardingStatus,
      status: sync.facility_status,
      verified: sync.verified,
    };
    if (onboardingStatus === 'approved') {
      update.approved_by = (await api.auth.me().catch(() => null))?.full_name || 'admin';
      update.approved_at = new Date().toISOString();
    }
    if (onboardingStatus === 'more_info_required') update.more_info_notes = opts.reason || '';
    if (onboardingStatus === 'rejected') update.rejection_reason = opts.reason || '';
    if (onboardingStatus === 'suspended') update.suspended_reason = opts.reason || '';
    try {
      await api.entities.Facility.update(f.id, update);
      await writeAudit({ action: `facility_${onboardingStatus}`, entityType: 'Facility', entityId: f.id, before, after: update, reason: opts.reason || '' });
      setFacilities((prev) => prev.map((x) => (x.id === f.id ? { ...x, ...update } : x)));
    } catch (e) {
      alert('Could not update: ' + (e?.message || 'error'));
    }
  }

  function promptAndAct(f, status, label) {
    const reason = window.prompt(`${label} — add a note (optional):`);
    if (reason === null) return;
    act(f, status, { reason });
  }

  const filtered = facilities.filter((f) => {
    if (filter !== 'all' && f.onboarding_status !== filter && !(filter === 'submitted' && !f.onboarding_status)) return false;
    const q = search.toLowerCase();
    return !q || (f.display_name || f.organization_name || '').toLowerCase().includes(q) || (f.license_number || '').toLowerCase().includes(q);
  });

  const counts = {
    submitted: facilities.filter((f) => f.onboarding_status === 'submitted' || !f.onboarding_status).length,
    under_review: facilities.filter((f) => f.onboarding_status === 'under_review').length,
    approved: facilities.filter((f) => f.onboarding_status === 'approved').length,
    rejected: facilities.filter((f) => f.onboarding_status === 'rejected').length,
    suspended: facilities.filter((f) => f.onboarding_status === 'suspended').length,
  };

  return (
    <div>
      <div className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-10">
        <h1 className="text-lg font-bold text-gray-900">Facility Approvals</h1>
        <p className="text-xs text-gray-500">Approve facilities before they can post shifts or view private professional information</p>
      </div>

      <div className="p-6 space-y-5">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <KpiBox icon={<Building2 className="w-5 h-5 text-indigo-600" />} bg="bg-indigo-50" label="Total Facilities" value={loading ? '—' : facilities.length} />
          <KpiBox icon={<Clock className="w-5 h-5 text-amber-600" />} bg="bg-amber-50" label="Submitted" value={loading ? '—' : counts.submitted} />
          <KpiBox icon={<ShieldCheck className="w-5 h-5 text-green-600" />} bg="bg-green-50" label="Approved" value={loading ? '—' : counts.approved} />
          <KpiBox icon={<Ban className="w-5 h-5 text-red-600" />} bg="bg-red-50" label="Suspended/Rejected" value={loading ? '—' : counts.suspended + counts.rejected} />
          <KpiBox icon={<ShieldAlert className="w-5 h-5 text-orange-600" />} bg="bg-orange-50" label="More Info" value={loading ? '—' : facilities.filter((f) => f.onboarding_status === 'more_info_required').length} />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search facilities or license #..."
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
          </div>
          <div className="flex gap-2 overflow-x-auto">
            {FILTERS.map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold capitalize whitespace-nowrap ${filter === f ? 'bg-[#6366f1] text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>{f.replace(/_/g, ' ')}</button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <p className="p-8 text-center text-sm text-gray-400">Loading…</p>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <Building2 className="w-8 h-8 text-gray-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-gray-700">No facilities in this stage</p>
              <p className="text-xs text-gray-400 mt-1">When a facility submits its registration, it appears here for approval.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">Facility</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">Type</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">License #</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">Status</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((f) => {
                    const sm = statusMeta(f.onboarding_status || 'draft');
                    return (
                      <tr key={f.id} className="border-b border-gray-50 last:border-0">
                        <td className="py-3 px-4 font-medium text-gray-900">{f.display_name || f.organization_name}{f.dba_name && <span className="text-gray-400 text-xs"> ({f.dba_name})</span>}</td>
                        <td className="py-3 px-4 text-gray-600">{f.facility_type}</td>
                        <td className="py-3 px-4 text-gray-600">{f.license_number ? `${f.license_number} (${f.license_state || '—'})` : '—'}</td>
                        <td className="py-3 px-4"><span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${sm.bg} ${sm.text}`}>{sm.label}</span></td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(f.onboarding_status === 'submitted' || !f.onboarding_status) && (
                              <button onClick={() => act(f, 'under_review')} className="px-2 py-1 rounded-md bg-amber-100 text-amber-700 text-[10px] font-semibold hover:bg-amber-200">Start review</button>
                            )}
                            {(f.onboarding_status === 'under_review' || f.onboarding_status === 'more_info_required') && (
                              <button onClick={() => act(f, 'approved')} className="px-2 py-1 rounded-md bg-green-100 text-green-700 text-[10px] font-semibold hover:bg-green-200">Approve</button>
                            )}
                            {f.onboarding_status !== 'approved' && f.onboarding_status !== 'rejected' && f.onboarding_status !== 'suspended' && (
                              <button onClick={() => promptAndAct(f, 'more_info_required', 'Request more info')} className="px-2 py-1 rounded-md bg-orange-100 text-orange-700 text-[10px] font-semibold hover:bg-orange-200">More info</button>
                            )}
                            {f.onboarding_status !== 'rejected' && f.onboarding_status !== 'suspended' && (
                              <button onClick={() => promptAndAct(f, 'rejected', 'Reject')} className="px-2 py-1 rounded-md bg-red-100 text-red-700 text-[10px] font-semibold hover:bg-red-200">Reject</button>
                            )}
                            {f.onboarding_status === 'approved' && (
                              <button onClick={() => promptAndAct(f, 'suspended', 'Suspend')} className="px-2 py-1 rounded-md bg-red-100 text-red-700 text-[10px] font-semibold hover:bg-red-200"><Ban className="w-3 h-3 inline" /> Suspend</button>
                            )}
                            {(f.onboarding_status === 'suspended' || f.onboarding_status === 'rejected') && (
                              <button onClick={() => act(f, 'under_review')} className="px-2 py-1 rounded-md bg-blue-100 text-blue-700 text-[10px] font-semibold hover:bg-blue-200"><RotateCcw className="w-3 h-3 inline" /> Reinstate</button>
                            )}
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
        <p className="text-[11px] text-gray-400">Every facility approval, rejection, suspension, or more-info request is recorded in the audit log.</p>
      </div>
    </div>
  );
}

function KpiBox({ icon, bg, label, value }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center gap-3">
      <div className={`w-10 h-10 rounded-lg ${bg} flex items-center justify-center`}>{icon}</div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-[11px] text-gray-400">{label}</p>
      </div>
    </div>
  );
}