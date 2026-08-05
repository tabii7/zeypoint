// Shared helpers for the Functional Testing Center.

export const TEST_STATUS = {
  'Not Started': 'bg-gray-100 text-gray-600',
  'In Progress': 'bg-blue-100 text-blue-700',
  'Passed': 'bg-green-100 text-green-700',
  'Failed': 'bg-red-100 text-red-700',
  'Blocked': 'bg-amber-100 text-amber-700',
  'Skipped': 'bg-gray-100 text-gray-500',
  'Needs Review': 'bg-purple-100 text-purple-700',
  'Retest Required': 'bg-orange-100 text-orange-700',
  'Passed After Retest': 'bg-emerald-100 text-emerald-700',
  'Failed After Retest': 'bg-rose-100 text-rose-700',
};

export const SEVERITY = {
  Critical: 'bg-red-600 text-white',
  High: 'bg-orange-500 text-white',
  Medium: 'bg-amber-400 text-white',
  Low: 'bg-blue-400 text-white',
  Cosmetic: 'bg-gray-400 text-white',
};

export const PRIORITY = {
  Urgent: 'bg-red-600 text-white',
  High: 'bg-orange-500 text-white',
  Normal: 'bg-blue-500 text-white',
  Low: 'bg-gray-400 text-white',
};

export const DEFECT_STATUS = {
  New: 'bg-gray-100 text-gray-700',
  Confirmed: 'bg-blue-100 text-blue-700',
  Assigned: 'bg-indigo-100 text-indigo-700',
  'In Progress': 'bg-amber-100 text-amber-700',
  Fixed: 'bg-cyan-100 text-cyan-700',
  'Ready for Retest': 'bg-purple-100 text-purple-700',
  Reopened: 'bg-red-100 text-red-700',
  Deferred: 'bg-gray-200 text-gray-600',
  Duplicate: 'bg-gray-100 text-gray-500',
  Rejected: 'bg-rose-100 text-rose-700',
  Closed: 'bg-green-100 text-green-700',
};

export const TEST_MODULES = [
  'Login', 'Registration', 'Navigation', 'Documents', 'Staff Files', 'Permissions',
  'Timekeeping', 'Timesheets', 'Payroll', 'Paystubs', 'Direct Deposit', 'Messages',
  'Notifications', 'Forms', 'Buttons', 'Security', 'Mobile', 'Website', 'Database', 'Integrations',
];

export const USER_ROLES = [
  'Applicant', 'Caregiver', 'W-2 Employee', 'Independent Contractor', 'Recruiter',
  'Supervisor', 'Scheduler', 'HR', 'Payroll Specialist', 'Payroll Manager',
  'Training Coordinator', 'Compliance Reviewer', 'Administrator', 'Owner',
];

// A test passes ONLY when the actual result matches the expected result.
// URL mismatch also forces a failure. Empty actual = failure.
export function compareResult(expected, actual, expectedUrl, actualUrl) {
  if (!expected || !expected.trim()) return 'Failed';
  if (!actual || !actual.trim()) return 'Failed';
  if (expected.trim().toLowerCase() !== actual.trim().toLowerCase()) return 'Failed';
  if (expectedUrl && expectedUrl.trim() && actualUrl && expectedUrl.trim() !== actualUrl.trim()) return 'Failed';
  return 'Passed';
}