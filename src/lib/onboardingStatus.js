// Shared onboarding/approval status model for professionals and facilities.
// Used by onboarding flows, admin approval dashboards, and the credential gate.

export const ONBOARDING_STATUSES = [
  'draft',
  'submitted',
  'under_review',
  'more_info_required',
  'approved',
  'suspended',
  'rejected',
  'expired',
];

export const STATUS_META = {
  draft: { label: 'Draft', bg: 'bg-gray-100', text: 'text-gray-600', dot: 'bg-gray-400' },
  submitted: { label: 'Submitted', bg: 'bg-blue-100', text: 'text-blue-700', dot: 'bg-blue-500' },
  under_review: { label: 'Under Review', bg: 'bg-amber-100', text: 'text-amber-700', dot: 'bg-amber-500' },
  more_info_required: { label: 'More Info Required', bg: 'bg-orange-100', text: 'text-orange-700', dot: 'bg-orange-500' },
  approved: { label: 'Approved', bg: 'bg-green-100', text: 'text-green-700', dot: 'bg-green-500' },
  suspended: { label: 'Suspended', bg: 'bg-red-100', text: 'text-red-700', dot: 'bg-red-500' },
  rejected: { label: 'Rejected', bg: 'bg-rose-100', text: 'text-rose-700', dot: 'bg-rose-500' },
  expired: { label: 'Expired', bg: 'bg-zinc-100', text: 'text-zinc-600', dot: 'bg-zinc-500' },
};

export function statusMeta(status) {
  return STATUS_META[status] || STATUS_META.draft;
}

// Maps the comprehensive onboarding_status to the legacy verification_status /
// facility status used by existing eligibility gates. Keeps existing
// consumers working while the rich lifecycle drives the UI.
export function syncLegacyStatus(onboardingStatus) {
  switch (onboardingStatus) {
    case 'approved': return { verification_status: 'verified', active: true, facility_status: 'active', verified: true };
    case 'suspended': return { verification_status: 'rejected', active: false, facility_status: 'suspended', verified: false };
    case 'rejected': return { verification_status: 'rejected', active: false, facility_status: 'suspended', verified: false };
    case 'expired': return { verification_status: 'rejected', active: false, facility_status: 'suspended', verified: false };
    case 'under_review': return { verification_status: 'under_review', active: false, facility_status: 'under_review', verified: false };
    case 'more_info_required': return { verification_status: 'pending', active: false, facility_status: 'under_review', verified: false };
    case 'submitted': return { verification_status: 'pending', active: false, facility_status: 'pending', verified: false };
    default: return { verification_status: 'pending', active: false, facility_status: 'pending', verified: false };
  }
}

// Credential verification statuses (CaregiverCredential.verification_status)
export const CREDENTIAL_STATUSES = [
  'missing', 'uploaded', 'under_review', 'verified', 'rejected', 'expiring_soon', 'expired', 'waived',
];

export const CREDENTIAL_STATUS_META = {
  missing: { label: 'Missing', bg: 'bg-gray-100', text: 'text-gray-600' },
  uploaded: { label: 'Uploaded', bg: 'bg-blue-100', text: 'text-blue-700' },
  under_review: { label: 'Under Review', bg: 'bg-amber-100', text: 'text-amber-700' },
  verified: { label: 'Verified', bg: 'bg-green-100', text: 'text-green-700' },
  rejected: { label: 'Rejected', bg: 'bg-red-100', text: 'text-red-700' },
  expiring_soon: { label: 'Expiring Soon', bg: 'bg-orange-100', text: 'text-orange-700' },
  expired: { label: 'Expired', bg: 'bg-zinc-200', text: 'text-zinc-700' },
  waived: { label: 'Waived', bg: 'bg-purple-100', text: 'text-purple-700' },
};

export function credentialStatusMeta(status) {
  return CREDENTIAL_STATUS_META[status] || CREDENTIAL_STATUS_META.missing;
}

// A credential is "satisfied" for eligibility only when an authorized reviewer
// has verified it (or it's waived). Upload alone never counts as verified.
export function isCredentialSatisfied(cred) {
  return cred && (cred.verification_status === 'verified' || cred.verification_status === 'waived');
}