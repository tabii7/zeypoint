import React, { useEffect, useState } from 'react';
import { api } from '@/api/apiClient';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import TestingNav from '@/components/zeypoint/TestingNav';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Loader2, RefreshCw, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { DEFECT_STATUS, SEVERITY } from '@/lib/testingUtils';

const RETEST_OUTCOMES = ['Passed After Retest', 'Failed After Retest', 'Issue Reopened', 'Blocked'];

export default function Retesting() {
  const [defects, setDefects] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [notes, setNotes] = useState({});

  useEffect(() => {
    api.auth.me().then(setUser).catch(() => {});
    load();
  }, []);

  async function load() {
    setLoading(true);
    const [d, c] = await Promise.all([
      api.entities.Defect.list('-created_date', 500).catch(() => []),
      api.entities.TestCase.list('-created_date', 500).catch(() => []),
    ]);
    // Retest queue: defects Fixed or Ready for Retest, or reopened
    const queue = (d || []).filter(x => ['Fixed', 'Ready for Retest', 'Reopened'].includes(x.status));
    setDefects(queue); setCases(c || []); setLoading(false);
  }

  async function submitRetest(defect, outcome) {
    const note = notes[defect.id] || '';
    const updates = { retest_status: outcome };
    if (outcome === 'Passed After Retest') {
      updates.status = 'Closed';
      updates.closed_by = user?.full_name || 'QA Tester';
      updates.closed_date = new Date().toISOString();
      updates.resolution = note || 'Retest passed.';
    } else if (outcome === 'Failed After Retest' || outcome === 'Issue Reopened') {
      updates.status = 'Reopened';
    }
    await api.entities.Defect.update(defect.id, updates);
    // Update linked test case retest result
    if (defect.related_test_case_id) {
      const tc = cases.find(c => c.id === defect.related_test_case_id);
      if (tc) {
        await api.entities.TestCase.update(tc.id, {
          retest_result: outcome,
          status: outcome === 'Passed After Retest' ? 'Passed After Retest' : 'Failed After Retest',
        });
      }
    }
    load();
  }

  return (
    <>
      <AdminPageHeader title="Retesting" subtitle="A defect closes only after a successful retest using the original test steps and expected result." />
      <TestingNav />
      <div className="p-4">
        {loading ? <Spinner /> : defects.length === 0 ? <Empty label="No defects awaiting retest" /> : (
          <div className="space-y-3">
            {defects.map(d => {
              const tc = cases.find(c => c.id === d.related_test_case_id);
              return (
                <div key={d.id} className="bg-white rounded-xl border border-gray-200 p-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-gray-900 text-sm">{d.defect_title}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${DEFECT_STATUS[d.status]}`}>{d.status}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${SEVERITY[d.severity]}`}>{d.severity}</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                    <div className="bg-indigo-50/50 rounded-lg p-3">
                      <p className="text-[11px] font-bold text-gray-500 uppercase">Original Expected Result</p>
                      <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{tc?.expected_result || d.expected_result || '—'}</p>
                      {tc?.test_steps && <><p className="text-[11px] font-bold text-gray-500 uppercase mt-2">Original Test Steps</p><p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{tc.test_steps}</p></>}
                    </div>
                    <div className="bg-red-50/50 rounded-lg p-3">
                      <p className="text-[11px] font-bold text-gray-500 uppercase">Original Actual Result</p>
                      <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{d.actual_result || '—'}</p>
                      {d.error_message && <p className="text-xs text-red-600 mt-1">{d.error_message}</p>}
                    </div>
                  </div>
                  <div className="mt-3">
                    <Label className="text-[11px] font-semibold text-gray-600">Retest Notes</Label>
                    <Textarea rows={2} value={notes[d.id] || ''} onChange={e => setNotes({ ...notes, [d.id]: e.target.value })} placeholder="Record what happened during retest…" className="mt-1" />
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <Button size="sm" onClick={() => submitRetest(d, 'Passed After Retest')} className="bg-green-600 hover:bg-green-700"><CheckCircle2 className="w-4 h-4 mr-1" /> Pass — Close Defect</Button>
                    <Button size="sm" variant="destructive" onClick={() => submitRetest(d, 'Failed After Retest')}><XCircle className="w-4 h-4 mr-1" /> Fail — Reopen</Button>
                    <Button size="sm" variant="outline" onClick={() => submitRetest(d, 'Issue Reopened')}><RotateCcw className="w-4 h-4 mr-1" /> Reopen</Button>
                    <Button size="sm" variant="outline" onClick={() => submitRetest(d, 'Blocked')}><RefreshCw className="w-4 h-4 mr-1" /> Blocked</Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

function Spinner() { return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>; }
function Empty({ label }) { return <div className="text-center py-16 text-gray-400 text-sm">{label}</div>; }