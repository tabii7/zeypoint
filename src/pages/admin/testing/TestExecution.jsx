import React, { useEffect, useState } from 'react';
import { api } from '@/api/apiClient';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import TestingNav from '@/components/zeypoint/TestingNav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, PlayCircle, GitCompareArrows, Bug, CheckCircle2, XCircle } from 'lucide-react';
import { TEST_STATUS, SEVERITY, compareResult } from '@/lib/testingUtils';

const STATUSES = ['Not Started', 'In Progress', 'Passed', 'Failed', 'Blocked', 'Skipped', 'Needs Review', 'Retest Required', 'Passed After Retest', 'Failed After Retest'];

export default function TestExecution() {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState('');
  const [actual, setActual] = useState('');
  const [actualUrl, setActualUrl] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('Not Started');
  const [saving, setSaving] = useState(false);
  const [verdict, setVerdict] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    api.auth.me().then(setUser).catch(() => {});
    api.entities.TestCase.filter({ status: 'Not Started' }, '-created_date', 200)
      .then(list => { setCases(list || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const selected = cases.find(c => c.id === selectedId);

  function pick(c) {
    setSelectedId(c.id); setActual(''); setActualUrl(''); setError(''); setStatus('In Progress'); setVerdict(null);
  }

  function runCompare() {
    if (!selected) return;
    const result = compareResult(selected.expected_result, actual, selected.expected_url, actualUrl);
    setVerdict(result);
    setStatus(result);
  }

  async function saveResult(createDefect) {
    if (!selected) return;
    // Enforce: cannot mark Passed when actual does not match expected.
    if (status === 'Passed') {
      const auto = compareResult(selected.expected_result, actual, selected.expected_url, actualUrl);
      if (auto !== 'Passed') {
        alert('Cannot mark Passed — the actual result does not match the expected result.');
        return;
      }
    }
    setSaving(true);
    try {
      const payload = {
        actual_result: actual,
        actual_url: actualUrl,
        error_message: error,
        status,
        tester: user?.full_name || 'QA Tester',
        execution_date: new Date().toISOString(),
        retest_required: status === 'Failed',
      };
      let defectId = selected.defect_id;
      if (createDefect && status === 'Failed') {
        const def = await api.entities.Defect.create({
          defect_title: `Failed: ${selected.test_case_name}`,
          related_test_case_id: selected.id,
          module: selected.module,
          feature: selected.feature,
          description: `Test case ${selected.test_case_id || selected.id} failed during execution.`,
          expected_result: selected.expected_result,
          actual_result: actual,
          steps_to_reproduce: selected.test_steps,
          severity: selected.severity_if_failed || 'Medium',
          priority: selected.priority || 'Normal',
          error_message: error,
          reported_by: user?.full_name || 'QA Tester',
          reported_date: new Date().toISOString(),
          status: 'New',
          retest_status: 'Pending',
        });
        defectId = def.id;
        payload.defect_id = defectId;
        payload.retest_required = true;
      }
      await api.entities.TestCase.update(selected.id, payload);
      // remove from queue, pick next
      setCases(prev => prev.filter(c => c.id !== selected.id));
      setSelectedId(''); setActual(''); setActualUrl(''); setError(''); setStatus('Not Started'); setVerdict(null);
    } finally { setSaving(false); }
  }

  return (
    <>
      <AdminPageHeader title="Test Execution" subtitle="Run a test, record the actual result, and auto-compare against the expected result." />
      <TestingNav />
      <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-gray-700">Queue — Not Started ({cases.length})</h3>
          {loading ? <Spinner /> : cases.length === 0 ? <Empty label="No pending tests" /> : (
            <div className="space-y-2 max-h-[70vh] overflow-y-auto zey-no-scrollbar">
              {cases.map(c => (
                <button key={c.id} onClick={() => pick(c)} className={`w-full text-left bg-white rounded-xl border p-3 transition-colors ${selectedId === c.id ? 'border-indigo-500 ring-1 ring-indigo-500' : 'border-gray-200 hover:border-gray-300'}`}>
                  <div className="flex items-center gap-2">
                    {c.test_case_id && <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">{c.test_case_id}</span>}
                    <span className="font-bold text-gray-900 text-sm truncate">{c.test_case_name}</span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">{c.module} · {c.user_role} · {c.platform}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          {!selected ? <Empty label="Select a test from the queue to execute" /> : (
            <div className="space-y-3">
              <div>
                <h3 className="font-bold text-gray-900">{selected.test_case_name}</h3>
                <p className="text-xs text-gray-500">{selected.module} · {selected.user_role} · {selected.platform} · {selected.browser}</p>
              </div>
              <Section title="Preconditions"><p className="text-sm text-gray-700 whitespace-pre-wrap">{selected.preconditions || '—'}</p></Section>
              <Section title="Test Steps"><p className="text-sm text-gray-700 whitespace-pre-wrap">{selected.test_steps || '—'}</p></Section>
              <Section title="Expected Result">
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{selected.expected_result}</p>
                {selected.expected_url && <p className="text-xs text-indigo-600 mt-1">Expected URL: {selected.expected_url}</p>}
              </Section>
              <div>
                <Label className="text-[11px] font-semibold text-gray-600">Actual Result *</Label>
                <Textarea rows={3} value={actual} onChange={e => setActual(e.target.value)} placeholder="Record exactly what occurred — page opened, URL, message, data shown…" className="mt-1" />
              </div>
              <div>
                <Label className="text-[11px] font-semibold text-gray-600">Actual URL</Label>
                <Input value={actualUrl} onChange={e => setActualUrl(e.target.value)} placeholder="/app/profile/documents" className="mt-1" />
              </div>
              <div>
                <Label className="text-[11px] font-semibold text-gray-600">Error Message (if any)</Label>
                <Input value={error} onChange={e => setError(e.target.value)} className="mt-1" />
              </div>
              <div className="flex items-center gap-2">
                <Button onClick={runCompare} variant="outline" size="sm"><GitCompareArrows className="w-4 h-4 mr-1" /> Auto-Compare</Button>
                {verdict && (
                  <span className={`inline-flex items-center gap-1 text-sm font-bold ${verdict === 'Passed' ? 'text-green-600' : 'text-red-600'}`}>
                    {verdict === 'Passed' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />} {verdict}
                  </span>
                )}
              </div>
              <div>
                <Label className="text-[11px] font-semibold text-gray-600">Status</Label>
                <select value={status} onChange={e => setStatus(e.target.value)} className="w-full h-9 rounded-md border border-gray-200 bg-white px-2 text-sm mt-1">
                  {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="flex gap-2 pt-1">
                <Button onClick={() => saveResult(false)} disabled={saving || !actual.trim()} size="sm">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4 mr-1" />} Save Result
                </Button>
                {status === 'Failed' && (
                  <Button onClick={() => saveResult(true)} disabled={saving} size="sm" variant="destructive">
                    <Bug className="w-4 h-4 mr-1" /> Save & Create Defect
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function Section({ title, children }) { return <div className="border-l-2 border-indigo-200 pl-3"><p className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">{title}</p>{children}</div>; }
function Spinner() { return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>; }
function Empty({ label }) { return <div className="text-center py-16 text-gray-400 text-sm">{label}</div>; }