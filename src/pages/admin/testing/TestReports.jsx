import React, { useEffect, useState, useMemo } from 'react';
import { api } from '@/api/apiClient';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import TestingNav from '@/components/zeypoint/TestingNav';
import { TEST_STATUS, DEFECT_STATUS, SEVERITY, TEST_MODULES } from '@/lib/testingUtils';
import { Printer, Download } from 'lucide-react';

const REPORTS = [
  'Test Execution Report', 'Passed Test Report', 'Failed Test Report', 'Defect Report',
  'Retest Report', 'Regression Report', 'Security Test Report', 'Website Test Report',
  'Mobile Test Report', 'Payroll Test Report', 'Document Test Report', 'User Role Test Report',
  'Release Readiness Report',
];

export default function TestReports() {
  const [cases, setCases] = useState([]);
  const [defects, setDefects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState(REPORTS[0]);
  const [fMod, setFMod] = useState('All');
  const [fTester, setFTester] = useState('All');
  const [fStatus, setFStatus] = useState('All');

  useEffect(() => {
    Promise.all([
      api.entities.TestCase.list('-created_date', 500).catch(() => []),
      api.entities.Defect.list('-created_date', 500).catch(() => []),
    ]).then(([c, d]) => { setCases(c || []); setDefects(d || []); setLoading(false); });
  }, []);

  const testers = useMemo(() => [...new Set((cases || []).map(c => c.tester).filter(Boolean)), 'All'], [cases]);

  const rows = useMemo(() => {
    let list = [];
    if (report.includes('Defect') || report === 'Retest Report') {
      list = defects;
      if (report === 'Retest Report') list = defects.filter(d => d.retest_status && d.retest_status !== 'Pending');
    } else {
      list = cases;
      if (report === 'Passed Test Report') list = cases.filter(c => c.status.startsWith('Passed'));
      if (report === 'Failed Test Report') list = cases.filter(c => c.status === 'Failed' || c.status === 'Failed After Retest');
      if (report === 'Security Test Report') list = cases.filter(c => c.module === 'Security' || c.module === 'Permissions');
      if (report === 'Website Test Report') list = cases.filter(c => c.platform === 'Website' || c.platform === 'Both');
      if (report === 'Mobile Test Report') list = cases.filter(c => c.platform === 'Mobile' || c.platform === 'Both');
      if (report === 'Payroll Test Report') list = cases.filter(c => ['Payroll', 'Paystubs', 'Direct Deposit', 'Timekeeping', 'Timesheets'].includes(c.module));
      if (report === 'Document Test Report') list = cases.filter(c => ['Documents', 'Staff Files'].includes(c.module));
      if (report === 'User Role Test Report') list = cases.filter(c => c.module === 'Permissions' || c.module === 'Navigation');
      if (report === 'Regression Report') list = cases.filter(c => c.retest_required || c.status === 'Passed After Retest');
      list = list.filter(c => (fMod === 'All' || c.module === fMod) && (fTester === 'All' || c.tester === fTester) && (fStatus === 'All' || c.status === fStatus));
    }
    return list;
  }, [report, cases, defects, fMod, fTester, fStatus]);

  function exportCSV() {
    const isDefect = report.includes('Defect') || report === 'Retest Report';
    const headers = isDefect ? ['Defect ID', 'Title', 'Severity', 'Status', 'Module', 'Assigned'] : ['Test Case ID', 'Name', 'Module', 'Status', 'Tester', 'Expected', 'Actual'];
    const lines = [headers.join(',')];
    rows.forEach(r => {
      if (isDefect) lines.push([r.defect_id, `"${(r.defect_title || '').replace(/"/g, '""')}"`, r.severity, r.status, r.module, r.assigned_developer].join(','));
      else lines.push([r.test_case_id, `"${(r.test_case_name || '').replace(/"/g, '""')}"`, r.module, r.status, r.tester, `"${(r.expected_result || '').replace(/"/g, '""')}"`, `"${(r.actual_result || '').replace(/"/g, '""')}"`].join(','));
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `${report.replace(/\s/g, '_')}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  const isDefect = report.includes('Defect') || report === 'Retest Report';

  return (
    <>
      <AdminPageHeader title="Test Reports" subtitle="Generate filtered reports from real testing data. Export to CSV or print.">
        <div className="flex gap-2">
          <button onClick={exportCSV} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg"><Download className="w-3.5 h-3.5" /> CSV</button>
          <button onClick={() => window.print()} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-gray-100 text-gray-700 rounded-lg"><Printer className="w-3.5 h-3.5" /> Print</button>
        </div>
      </AdminPageHeader>
      <TestingNav />
      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-2 items-center">
          <select value={report} onChange={e => setReport(e.target.value)} className="h-9 rounded-md border border-gray-200 bg-white px-2 text-sm font-semibold">
            {REPORTS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          {!isDefect && <>
            <select value={fMod} onChange={e => setFMod(e.target.value)} className="h-9 rounded-md border border-gray-200 bg-white px-2 text-sm">
              <option value="All">All Modules</option>
              {TEST_MODULES.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            <select value={fTester} onChange={e => setFTester(e.target.value)} className="h-9 rounded-md border border-gray-200 bg-white px-2 text-sm">
              {testers.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={fStatus} onChange={e => setFStatus(e.target.value)} className="h-9 rounded-md border border-gray-200 bg-white px-2 text-sm">
              <option value="All">All Statuses</option>
              {Object.keys(TEST_STATUS).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </>}
        </div>

        {loading ? <Spinner /> : rows.length === 0 ? <Empty label="No records for this report" /> : (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-[11px] uppercase text-gray-500">
                  <tr>
                    {isDefect ? ['Defect ID', 'Title', 'Severity', 'Status', 'Module', 'Assigned'].map(h => <th key={h} className="text-left px-3 py-2 font-semibold">{h}</th>)
                      : ['ID', 'Name', 'Module', 'Status', 'Tester', 'Expected', 'Actual'].map(h => <th key={h} className="text-left px-3 py-2 font-semibold">{h}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.map(r => (
                    <tr key={r.id} className="hover:bg-gray-50">
                      {isDefect ? <>
                        <td className="px-3 py-2 text-[11px] font-bold text-red-600">{r.defect_id || '—'}</td>
                        <td className="px-3 py-2 font-medium text-gray-800">{r.defect_title}</td>
                        <td className="px-3 py-2"><span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${SEVERITY[r.severity]}`}>{r.severity}</span></td>
                        <td className="px-3 py-2"><span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${DEFECT_STATUS[r.status]}`}>{r.status}</span></td>
                        <td className="px-3 py-2 text-gray-600">{r.module}</td>
                        <td className="px-3 py-2 text-gray-600">{r.assigned_developer || '—'}</td>
                      </> : <>
                        <td className="px-3 py-2 text-[11px] font-bold text-indigo-600">{r.test_case_id || '—'}</td>
                        <td className="px-3 py-2 font-medium text-gray-800">{r.test_case_name}</td>
                        <td className="px-3 py-2 text-gray-600">{r.module}</td>
                        <td className="px-3 py-2"><span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${TEST_STATUS[r.status]}`}>{r.status}</span></td>
                        <td className="px-3 py-2 text-gray-600">{r.tester || '—'}</td>
                        <td className="px-3 py-2 text-gray-600 max-w-[200px] truncate">{r.expected_result}</td>
                        <td className="px-3 py-2 text-gray-600 max-w-[200px] truncate">{r.actual_result || '—'}</td>
                      </>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-3 py-2 text-xs text-gray-500 bg-gray-50 border-t border-gray-100">{rows.length} record(s)</div>
          </div>
        )}
      </div>
    </>
  );
}

function Spinner() { return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>; }
function Empty({ label }) { return <div className="text-center py-16 text-gray-400 text-sm">{label}</div>; }