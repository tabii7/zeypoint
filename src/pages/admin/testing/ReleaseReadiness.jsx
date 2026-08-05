import React, { useEffect, useState, useMemo } from 'react';
import { api } from '@/api/apiClient';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import TestingNav from '@/components/zeypoint/TestingNav';
import { CheckCircle2, XCircle, AlertOctagon, Rocket } from 'lucide-react';

export default function ReleaseReadiness() {
  const [cases, setCases] = useState([]);
  const [defects, setDefects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.entities.TestCase.list('-created_date', 500).catch(() => []),
      api.entities.Defect.list('-created_date', 500).catch(() => []),
    ]).then(([c, d]) => { setCases(c || []); setDefects(d || []); setLoading(false); });
  }, []);

  const readiness = useMemo(() => {
    const openDefects = defects.filter(d => !['Closed', 'Rejected', 'Duplicate', 'Deferred'].includes(d.status));
    const criticalOpen = openDefects.filter(d => d.severity === 'Critical').length;
    const highOpen = openDefects.filter(d => d.severity === 'High').length;
    const loginFailed = cases.some(c => c.module === 'Login' && c.status === 'Failed');
    const securityFailed = cases.some(c => c.module === 'Security' && c.status === 'Failed');
    const payrollFailed = cases.some(c => c.module === 'Payroll' && c.status === 'Failed');
    const docsFailed = cases.some(c => (c.module === 'Documents' || c.module === 'Staff Files') && c.status === 'Failed');

    const blockers = [];
    if (criticalOpen) blockers.push(`${criticalOpen} open Critical defect(s)`);
    if (highOpen && (payrollFailed || securityFailed)) blockers.push(`${highOpen} open High defect(s) in payroll/security`);
    if (loginFailed) blockers.push('Login testing failed');
    if (securityFailed) blockers.push('Data privacy / security testing failed');
    if (docsFailed) blockers.push('Documents assigned to wrong staff / document testing failed');

    const status = blockers.length === 0 ? 'Ready for Release' : (criticalOpen || loginFailed || securityFailed ? 'Not Ready' : 'Conditionally Ready');

    const executed = cases.filter(c => !['Not Started', 'Skipped'].includes(c.status));
    const passed = executed.filter(c => c.status.startsWith('Passed')).length;
    const failed = executed.filter(c => c.status === 'Failed' || c.status === 'Failed After Retest').length;
    const critical = cases.filter(c => c.priority === 'Urgent' || c.severity_if_failed === 'Critical');
    const criticalPassed = critical.filter(c => c.status.startsWith('Passed')).length;
    const criticalFailed = critical.filter(c => c.status === 'Failed').length;
    const high = cases.filter(c => c.priority === 'High');
    const highPassed = high.filter(c => c.status.startsWith('Passed')).length;
    const highFailed = high.filter(c => c.status === 'Failed').length;

    const modules = ['Login', 'Documents', 'Payroll', 'Security', 'Mobile', 'Website', 'Navigation', 'Permissions'];
    const moduleStatus = modules.map(m => {
      const mc = cases.filter(c => c.module === m);
      const mFailed = mc.some(c => c.status === 'Failed');
      const mPassed = mc.length > 0 && mc.every(c => c.status.startsWith('Passed') || c.status === 'Not Started');
      return { module: m, total: mc.length, failed: mc.filter(c => c.status === 'Failed').length, complete: mc.length > 0 && !mFailed };
    });

    return { status, blockers, criticalOpen, highOpen, passed, failed, criticalPassed, criticalFailed, highPassed, highFailed, moduleStatus };
  }, [cases, defects]);

  if (loading) return <><AdminPageHeader title="Release Readiness" /><TestingNav /><div className="p-4"><Spinner /></div></>;

  const statusColor = { 'Ready for Release': 'bg-green-100 text-green-700 border-green-300', 'Conditionally Ready': 'bg-amber-100 text-amber-700 border-amber-300', 'Not Ready': 'bg-red-100 text-red-700 border-red-300', 'Blocked': 'bg-red-100 text-red-700 border-red-300' }[readiness.status];

  return (
    <>
      <AdminPageHeader title="Release Readiness" subtitle="The system will not show Ready when a Critical defect is open or login/security/payroll testing failed." />
      <TestingNav />
      <div className="p-4 space-y-4">
        <div className={`rounded-xl border-2 p-5 flex items-center gap-4 ${statusColor}`}>
          <Rocket className="w-10 h-10" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wide opacity-70">Release Status</p>
            <p className="text-2xl font-extrabold">{readiness.status}</p>
          </div>
        </div>

        {readiness.blockers.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <p className="text-sm font-bold text-red-700 mb-2 flex items-center gap-1"><AlertOctagon className="w-4 h-4" /> Release Blockers</p>
            <ul className="list-disc list-inside text-sm text-red-600 space-y-1">
              {readiness.blockers.map((b, i) => <li key={i}>{b}</li>)}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Metric label="Critical Tests Passed" value={readiness.criticalPassed} tone="green" />
          <Metric label="Critical Tests Failed" value={readiness.criticalFailed} tone="red" />
          <Metric label="High Tests Passed" value={readiness.highPassed} tone="green" />
          <Metric label="High Tests Failed" value={readiness.highFailed} tone="red" />
          <Metric label="Open Critical Defects" value={readiness.criticalOpen} tone="red" />
          <Metric label="Open High Defects" value={readiness.highOpen} tone="orange" />
          <Metric label="Total Passed" value={readiness.passed} tone="green" />
          <Metric label="Total Failed" value={readiness.failed} tone="red" />
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="text-sm font-bold text-gray-800 mb-3">Module Completion</h3>
          <div className="space-y-2">
            {readiness.moduleStatus.map(m => (
              <div key={m.module} className="flex items-center justify-between text-sm">
                <span className="font-medium text-gray-700">{m.module}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">{m.total} cases</span>
                  {m.total === 0 ? <span className="text-xs text-gray-400">—</span>
                    : m.complete ? <span className="inline-flex items-center gap-1 text-green-600 text-xs font-semibold"><CheckCircle2 className="w-3.5 h-3.5" /> Complete</span>
                    : <span className="inline-flex items-center gap-1 text-red-600 text-xs font-semibold"><XCircle className="w-3.5 h-3.5" /> {m.failed} failed</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function Metric({ label, value, tone }) {
  const tones = { green: 'text-green-600', red: 'text-red-600', orange: 'text-orange-600' };
  return <div className="bg-white rounded-xl border border-gray-200 p-3"><p className="text-[11px] font-medium text-gray-500">{label}</p><p className={`text-2xl font-extrabold ${tones[tone]}`}>{value}</p></div>;
}
function Spinner() { return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>; }