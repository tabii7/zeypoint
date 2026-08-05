import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState } from '@/components/zeypoint/FacilityShell';
import { ShieldCheck, AlertTriangle, Info } from 'lucide-react';

export default function CredentialsCompliance() {
  const { facility } = useFacility();
  const [credentials, setCredentials] = useState([]);
  const [requirements, setRequirements] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [creds, reqs, asg] = await Promise.all([
          api.entities.CaregiverCredential.filter({}).catch(() => []),
          api.entities.CredentialRequirement.filter({}).catch(() => []),
          api.entities.ShiftAssignment.filter({ facility_id: facility?.id }).catch(() => []),
        ]);
        const assignedUserIds = new Set((asg || []).filter((a) => a.caregiver_user_id).map((a) => a.caregiver_user_id));
        // Only show credentials for caregivers assigned to this facility (assignment-safe, no private docs)
        setCredentials((creds || []).filter((c) => assignedUserIds.has(c.caregiver_user_id)));
        setRequirements(reqs || []);
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  const today = new Date();
  const expiringSoon = (c) => c.expiration_date && (new Date(c.expiration_date) - today) / 86400000 <= 30;

  if (loading) return <Page><LoadingState label="Loading compliance…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Credentials & Compliance" subtitle="Assignment-safe credential status for your assigned caregivers." />
      <div className="mb-4 p-3 rounded-xl bg-[#F7F5FB] text-xs text-[#667085] flex items-start gap-2">
        <Info className="w-4 h-4 mt-0.5 shrink-0" />
        For privacy, this view shows only verification status and expiration — never private identity, medical, bank or background report documents.
      </div>
      {credentials.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No credentials to show" message="Verified credential summaries for your assigned caregivers appear here once they're assigned." />
      ) : (
        <div className="space-y-2">
          {credentials.map((c) => (
            <Card key={c.id}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-[#172033]">{c.name}</p>
                  <p className="text-xs text-[#667085]">{c.category} · {c.issuing_state || ''} {c.license_number ? `· ${c.license_number}` : ''}</p>
                </div>
                <div className="text-right">
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${c.verification_status === 'verified' ? 'bg-[#159447]/10 text-[#159447]' : c.verification_status === 'expiring' ? 'bg-amber-100 text-amber-700' : c.verification_status === 'rejected' ? 'bg-red-100 text-[#D93045]' : 'bg-gray-100 text-gray-600'}`}>{c.verification_status}</span>
                  {c.expiration_date && <p className="text-xs text-[#667085] mt-1">Expires {c.expiration_date}</p>}
                </div>
              </div>
              {expiringSoon(c) && <div className="mt-2 flex items-center gap-1.5 text-xs text-amber-700"><AlertTriangle className="w-3.5 h-3.5" /> Expiring within 30 days — remind the caregiver to renew.</div>}
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}