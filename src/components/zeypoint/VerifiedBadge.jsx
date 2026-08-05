import React from 'react';
import { ShieldCheck } from 'lucide-react';

// Shows only when a caregiver's Compliance Passport documents have been
// admin-approved (CaregiverProfile.verification_status === 'verified').
export default function VerifiedBadge({ verificationStatus, className = '' }) {
  if (verificationStatus !== 'verified') return null;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold leading-none ${className}`}
      style={{
        background: 'linear-gradient(135deg, #2E1A47 0%, #0288D1 100%)',
        color: '#fff',
      }}
      title="Compliance Passport approved by ZEYPOINT admin"
    >
      <ShieldCheck className="w-3 h-3" />
      Verified ZEYPOINT Professional
    </span>
  );
}