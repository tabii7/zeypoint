import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { FileText, Check, X, Clock, Search, ShieldCheck, Ban } from 'lucide-react';
import { credentialStatusMeta } from '@/lib/onboardingStatus';
import { writeAudit } from '@/lib/audit';

const FILTERS = ['uploaded', 'under_review', 'verified', 'rejected', 'expiring_soon', 'expired', 'waived', 'all'];

// Credential & compliance review. A credential is only "verified" when an
// authorized reviewer approves it here — uploading a file alone never sets it.
export default function CredentialVerification() {
  const [creds, setCreds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('uploaded');

  useEffect(() => {
    api.entities.CaregiverCredential.filter({}, '-created_date', 200)
      .then(setCreds)
      .catch(() => setCreds([]))
      .finally(() => setLoading(false));
  }, []);

  async function decide(c, status, opts = {}) {
    const me = await api.auth.me().catch(() => null);
    const reviewer = me?.full_name || me?.email || 'admin';
    const before = { verification_status: c.verification_status, reviewer: c.reviewer };
    const now = new Date().toISOString();
    const update = {
      verification_status: status,
      reviewer,
      verified_by: reviewer,
      verified_at: now,
      verification_date: now.slice(0, 10),
      verification_source: 'manual',
    };
    if (status === 'rejected') update.rejection_reason = opts.reason || '';
    if (status === 'waived') update.renewal_status = 'none';
    const entry = `${now} · ${reviewer} · ${c.verification_status} → ${status}${opts.reason ? ` · "${opts.reason}"` : ''}`;
    update.audit_history = [...(c.audit_history || []), entry];
    try {
      await api.entities.CaregiverCredential.update(c.id, update);
      await writeAudit({ action: `credential_${status}`, entityType: 'CaregiverCredential', entityId: c.id, before, after: update, reason: opts.reason || '' });
      setCreds((prev) => prev.map((x) => (x.id === c.id ? { ...x, ...update } : x)));
    } catch (e) {
      alert('Could not update: ' + (e?.message || 'error'));
    }
  }

  function promptAndDecide(c, status, label) {
    const reason = window.prompt(`${label} — add a reason (optional):`);
    if (reason === null) return;
    decide(c, status, { reason });
  }

  const visible = creds.filter((c) => {
    if (filter !== 'all' && c.verification_status !== filter) return false;
    const q = search.toLowerCase();
    return !q || (c.name || '').toLowerCase().includes(q) || (c.category || '').toLowerCase().includes(q) || (c.license_number || '').toLowerCase().includes(q);
  });

  const queueCount = creds.filter((c) => c.verification_status === 'uploaded' || c.verification_status === 'under_review').length;

  return (
    <div>
      <div className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-10 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Credential & Compliance Review</h1>
          <p className="text-xs text-gray-500">Verify professional credentials — a file upload alone never marks a credential verified</p>
        </div>
        <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-amber-100 text-amber-700">{queueCount} in queue</span>
      </div>

      <div className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search credentials..."
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
          </div>
          <div className="flex gap-2 overflow-x-auto">
            {FILTERS.map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold capitalize whitespace-nowrap ${filter === f ? 'bg-[#6366f1] text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>{f.replace(/_/g, ' ')}</button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-gray-400 text-center py-8">Loading…</p>
        ) : visible.length === 0 ? (
          <div className="p-12 text-center">
            <Clock className="w-8 h-8 text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-gray-700">No credentials to review</p>
            <p className="text-xs text-gray-400 mt-1">When professionals upload credentials during onboarding, they appear here for verification.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {visible.map((c) => {
              const sm = credentialStatusMeta(c.verification_status);
              return (
                <div key={c.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0"><FileText className="w-5 h-5 text-indigo-600" /></div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-gray-900 truncate">{c.name}</p>
                      <p className="text-xs text-gray-400">{c.category}{c.license_number ? ` · #${c.license_number}` : ''}{c.issuing_state ? ` · ${c.issuing_state}` : ''}</p>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-gray-400">
                        <span>Uploaded: {c.created_date ? new Date(c.created_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}</span>
                        {c.expiration_date && <span>Expires: {new Date(c.expiration_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>}
                        {c.reviewer && <span>Reviewer: {c.reviewer}</span>}
                      </div>
                      {c.file_url && <a href={c.file_url} target="_blank" rel="noreferrer" className="text-xs text-indigo-500 hover:underline mt-1 inline-block">View file →</a>}
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${sm.bg} ${sm.text}`}>{sm.label}</span>
                  </div>

                  {(c.verification_status === 'uploaded' || c.verification_status === 'under_review') && (
                    <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-gray-50">
                      <button onClick={() => decide(c, 'under_review')} className="px-3 py-1.5 rounded-lg bg-amber-100 text-amber-700 text-xs font-semibold flex items-center gap-1 hover:bg-amber-200"><Clock className="w-3 h-3" /> Review</button>
                      <button onClick={() => decide(c, 'verified')} className="px-3 py-1.5 rounded-lg bg-green-100 text-green-700 text-xs font-semibold flex items-center gap-1 hover:bg-green-200"><Check className="w-3 h-3" /> Verify</button>
                      <button onClick={() => promptAndDecide(c, 'rejected', 'Reject credential')} className="px-3 py-1.5 rounded-lg bg-red-100 text-red-700 text-xs font-semibold flex items-center gap-1 hover:bg-red-200"><X className="w-3 h-3" /> Reject</button>
                      <button onClick={() => decide(c, 'waived')} className="px-3 py-1.5 rounded-lg bg-purple-100 text-purple-700 text-xs font-semibold flex items-center gap-1 hover:bg-purple-200"><ShieldCheck className="w-3 h-3" /> Waive</button>
                    </div>
                  )}
                  {c.rejection_reason && <p className="mt-2 text-[11px] text-red-500">Rejection reason: {c.rejection_reason}</p>}
                  {c.audit_history && c.audit_history.length > 0 && (
                    <details className="mt-2">
                      <summary className="text-[11px] text-gray-400 cursor-pointer">Audit history ({c.audit_history.length})</summary>
                      <div className="mt-1 space-y-0.5">{c.audit_history.slice(-5).map((h, i) => <p key={i} className="text-[10px] text-gray-400">{h}</p>)}</div>
                    </details>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <p className="text-[11px] text-gray-400 mt-4">Every verification decision records the reviewer, timestamp, and reason in the audit log and on the credential.</p>
      </div>
    </div>
  );
}