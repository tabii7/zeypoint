import React from 'react';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import TestingNav from '@/components/zeypoint/TestingNav';
import { ShieldCheck, AlertTriangle, UserCheck } from 'lucide-react';

const AUTHORIZED_ROLES = ['Owner', 'Administrator', 'Quality Assurance Tester', 'Developer', 'Project Manager', 'Authorized Supervisor'];

const TEST_ACCOUNTS = [
  { role: 'Test Applicant', email: 'qa.applicant@test.local', note: 'TEST RECORD — NOT REAL STAFF' },
  { role: 'Test Caregiver', email: 'qa.caregiver@test.local', note: 'TEST RECORD — NOT REAL STAFF' },
  { role: 'Test W-2 Employee', email: 'qa.w2@test.local', note: 'TEST RECORD — NOT REAL STAFF' },
  { role: 'Test Contractor', email: 'qa.contractor@test.local', note: 'TEST RECORD — NOT REAL STAFF' },
  { role: 'Test Recruiter', email: 'qa.recruiter@test.local', note: 'TEST RECORD — NOT REAL STAFF' },
  { role: 'Test Supervisor', email: 'qa.supervisor@test.local', note: 'TEST RECORD — NOT REAL STAFF' },
  { role: 'Test HR', email: 'qa.hr@test.local', note: 'TEST RECORD — NOT REAL STAFF' },
  { role: 'Test Payroll User', email: 'qa.payroll@test.local', note: 'TEST RECORD — NOT REAL STAFF' },
  { role: 'Test Administrator', email: 'qa.admin@test.local', note: 'TEST RECORD — NOT REAL STAFF' },
];

const RULES = [
  'A test passes ONLY when the actual result matches the expected result.',
  'A test case cannot be completed without an Expected Result.',
  'Passed status is blocked when the actual result does not match the expected result.',
  'A failed test must create a defect.',
  'A defect closes only after a successful retest.',
  'Do not use real Social Security numbers or bank accounts during testing.',
  'Do not send messages to real customers or staff during testing.',
  'All test data must be clearly marked: TEST RECORD — NOT REAL STAFF.',
];

export default function TestingSettings() {
  return (
    <>
      <AdminPageHeader title="Testing Settings" subtitle="Access control, test data rules, and the simple testing rule." />
      <TestingNav />
      <div className="p-4 space-y-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2 mb-3"><ShieldCheck className="w-4 h-4 text-indigo-600" /> Authorized Roles</h3>
          <div className="flex flex-wrap gap-2">
            {AUTHORIZED_ROLES.map(r => <span key={r} className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-semibold"><UserCheck className="w-3 h-3" /> {r}</span>)}
          </div>
          <p className="text-xs text-gray-500 mt-3">Access is currently enforced to Administrator accounts. Finer role gating (QA Tester, Developer, etc.) requires custom roles on the User entity.</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2 mb-3"><AlertTriangle className="w-4 h-4 text-amber-500" /> Simple Testing Rule</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[11px] uppercase text-gray-500"><tr><th className="text-left py-1.5">Section</th><th className="text-left py-1.5">Meaning</th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                <tr><td className="py-2 font-semibold text-gray-700">Requirement</td><td className="py-2 text-gray-600">What the app must do</td></tr>
                <tr><td className="py-2 font-semibold text-gray-700">Test steps</td><td className="py-2 text-gray-600">How the tester checks it</td></tr>
                <tr><td className="py-2 font-semibold text-gray-700">Expected result</td><td className="py-2 text-gray-600">What should happen</td></tr>
                <tr><td className="py-2 font-semibold text-gray-700">Actual result</td><td className="py-2 text-gray-600">What really happened</td></tr>
                <tr><td className="py-2 font-semibold text-gray-700">Result</td><td className="py-2 text-gray-600">Pass or fail</td></tr>
                <tr><td className="py-2 font-semibold text-gray-700">Defect</td><td className="py-2 text-gray-600">The issue that must be corrected</td></tr>
                <tr><td className="py-2 font-semibold text-gray-700">Retest</td><td className="py-2 text-gray-600">Confirmation that the correction works</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="text-sm font-bold text-gray-800 mb-3">Quality Rules Enforced</h3>
          <ul className="space-y-1.5">
            {RULES.map((r, i) => <li key={i} className="flex items-start gap-2 text-sm text-gray-600"><span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" /> {r}</li>)}
          </ul>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="text-sm font-bold text-gray-800 mb-3">Safe Test Accounts</h3>
          <div className="space-y-1.5">
            {TEST_ACCOUNTS.map(a => (
              <div key={a.role} className="flex items-center justify-between text-sm border-b border-gray-50 last:border-0 py-1.5">
                <span className="font-medium text-gray-700">{a.role}</span>
                <span className="text-gray-500 text-xs">{a.email}</span>
                <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">{a.note}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}