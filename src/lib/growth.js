import { api } from '@/api/apiClient';

// Builds a ZEYPOINT referral code from a user id (ZP- prefix + base36 slug).
export function buildReferralCode(userId = '') {
  const slug = (userId || '').replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase() || 'ZEYPT';
  return `ZP-${slug}`;
}

// High-level milestones shown to a referrer. Private onboarding detail of the
// referred person is never exposed — only aggregate status.
export const REFERRAL_MILESTONES = [
  { key: 'sent', label: 'Invited' },
  { key: 'joined', label: 'Joined' },
  { key: 'onboarding_approved', label: 'Onboarded' },
  { key: 'first_shift', label: 'First Shift' },
  { key: 'qualified', label: 'Qualified' },
];

export const AWARD_STATUS_LABELS = {
  pending_review: 'Pending Review',
  approved: 'Approved',
  paid: 'Paid',
  credited: 'Credited',
  denied: 'Denied',
  expired: 'Expired',
};

export const PROGRAM_STATUS_LABELS = {
  draft: 'Draft',
  disabled: 'Disabled',
  active: 'Active',
  paused: 'Paused',
  terminated: 'Terminated',
};

export const LAUNCH_CHECKLIST = [
  { key: 'legal_approval', label: 'Legal approval' },
  { key: 'budget_approval', label: 'Budget approval' },
  { key: 'tax_review', label: 'Tax review' },
  { key: 'worker_classification_review', label: 'Worker classification review' },
  { key: 'payment_processor_readiness', label: 'Payment processor readiness' },
  { key: 'terms_published', label: 'Terms published' },
  { key: 'fraud_rules_tested', label: 'Fraud rules tested' },
  { key: 'consent_verified', label: 'Consent verified' },
  { key: 'disclosure_verified', label: 'Disclosure verified' },
  { key: 'support_ready', label: 'Support ready' },
  { key: 'test_completed', label: 'Test completed' },
];

// Eligibility is computed server-side before any redemption. This helper only
// provides a read-only preview for the UI from already-evaluated records.
export async function loadCaregiverRewards(userId) {
  const [programs, progress, awards, relationships, invitations] = await Promise.all([
    api.entities.IncentiveProgram.filter({ program_type: 'caregiver' }),
    api.entities.IncentiveProgress.filter({ user_id: userId }),
    api.entities.IncentiveAward.filter({ user_id: userId }),
    api.entities.ReferralRelationship.filter({ referrer_user_id: userId }),
    api.entities.ReferralInvitation.filter({ referrer_user_id: userId }),
  ]);
  return { programs: programs || [], progress: progress || [], awards: awards || [], relationships: relationships || [], invitations: invitations || [] };
}

export async function loadFacilityCredits(orgId) {
  const [programs, awards, relationships] = await Promise.all([
    api.entities.IncentiveProgram.filter({ program_type: 'facility' }),
    api.entities.IncentiveAward.filter({ organization_id: orgId }),
    api.entities.ReferralRelationship.filter({ referrer_user_id: orgId }),
  ]);
  return { programs: programs || [], awards: awards || [], relationships: relationships || [] };
}