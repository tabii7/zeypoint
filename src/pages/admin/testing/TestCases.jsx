import React, { useEffect, useState, useMemo } from 'react';
import { api } from '@/api/apiClient';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import TestingNav from '@/components/zeypoint/TestingNav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, Pencil, Trash2, Loader2, Search } from 'lucide-react';
import { TEST_STATUS, SEVERITY, PRIORITY, TEST_MODULES, USER_ROLES } from '@/lib/testingUtils';

const PLATFORMS = ['Website', 'Mobile', 'Both'];
const BROWSERS = ['Chrome', 'Edge', 'Firefox', 'Safari', 'N/A'];
const STATUSES = Object.keys(TEST_STATUS);
const SEVERITIES = Object.keys(SEVERITY);
const PRIORITIES = Object.keys(PRIORITY);

export default function TestCases() {
  const [cases, setCases] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank());
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState('');
  const [fMod, setFMod] = useState('All');
  const [fStatus, setFStatus] = useState('All');
  const [fRole, setFRole] = useState('All');

  useEffect(() => { load(); }, []);

  function blank() {
    return { test_case_id: '', test_case_name: '', module: 'Login', feature: '', page: '', user_role: 'Caregiver', platform: 'Both', browser: 'N/A', device: '', priority: 'Normal', severity_if_failed: 'Medium', preconditions: '', test_data: '', test_steps: '', expected_result: '', expected_url: '', test_plan_id: '', notes: '' };
  }

  async function load() {
    setLoading(true);
    const [c, p] = await Promise.all([
      api.entities.TestCase.list('-created_date', 500).catch(() => []),
      api.entities.TestPlan.list('-created_date', 100).catch(() => []),
    ]);
    setCases(c || []); setPlans(p || []); setLoading(false);
  }

  const filtered = useMemo(() => cases.filter(c =>
    (fMod === 'All' || c.module === fMod) &&
    (fStatus === 'All' || c.status === fStatus) &&
    (fRole === 'All' || c.user_role === fRole) &&
    (!q || (c.test_case_name || '').toLowerCase().includes(q.toLowerCase()) || (c.test_case_id || '').toLowerCase().includes(q.toLowerCase()))
  ), [cases, fMod, fStatus, fRole, q]);

  function openNew() { setEditing(null); setForm(blank()); setOpen(true); }
  function openEdit(c) { setEditing(c); setForm({ ...c }); setOpen(true); }

  async function save() {
    if (!form.test_case_name.trim() || !form.expected_result.trim()) return;
    setSaving(true);
    const payload = { ...form };
    try {
      if (editing) await api.entities.TestCase.update(editing.id, payload);
      else await api.entities.TestCase.create(payload);
      setOpen(false); load();
    } finally { setSaving(false); }
  }

  async function remove(id) { if (!confirm('Delete this test case?')) return; await api.entities.TestCase.delete(id); load(); }

  return (
    <>
      <AdminPageHeader title="Test Cases" subtitle="Every test case must state a specific expected result. A case cannot pass unless actual matches expected.">
        <Button onClick={openNew} size="sm"><Plus className="w-4 h-4 mr-1" /> New Case</Button>
      </AdminPageHeader>
      <TestingNav />
      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 absolute left-2.5 top-2.5 text-gray-400" />
            <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name or ID…" className="pl-8" />
          </div>
          <Select value={fMod} options={['All', ...TEST_MODULES]} onChange={setFMod} />
          <Select value={fStatus} options={['All', ...STATUSES]} onChange={setFStatus} />
          <Select value={fRole} options={['All', ...USER_ROLES]} onChange={setFRole} />
        </div>

        {loading ? <Spinner /> : filtered.length === 0 ? <Empty label="No test cases match" /> : (
          <div className="space-y-2">
            {filtered.map(c => (
              <div key={c.id} className="bg-white rounded-xl border border-gray-200 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {c.test_case_id && <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">{c.test_case_id}</span>}
                      <h3 className="font-bold text-gray-900 text-sm truncate">{c.test_case_name}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${TEST_STATUS[c.status]}`}>{c.status}</span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">{c.module} · {c.feature || '—'} · {c.user_role} · {c.platform}</p>
                    <div className="mt-1.5 text-[11px] text-gray-600">
                      <span className="font-semibold text-gray-700">Expected:</span> <span className="line-clamp-1">{c.expected_result}</span>
                    </div>
                    {c.actual_result && (
                      <div className="mt-0.5 text-[11px] text-gray-600">
                        <span className="font-semibold text-gray-700">Actual:</span> <span className="line-clamp-1">{c.actual_result}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button size="sm" variant="outline" onClick={() => openEdit(c)}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button size="sm" variant="outline" onClick={() => remove(c.id)}><Trash2 className="w-3.5 h-3.5 text-red-500" /></Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Edit Test Case' : 'New Test Case'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Test Case ID"><Input value={form.test_case_id} onChange={e => setForm({ ...form, test_case_id: e.target.value })} placeholder="DOC-001" /></Field>
            <Field label="Test Case Name *"><Input value={form.test_case_name} onChange={e => setForm({ ...form, test_case_name: e.target.value })} /></Field>
            <Field label="Module"><Select value={form.module} options={TEST_MODULES} onChange={v => setForm({ ...form, module: v })} /></Field>
            <Field label="Feature"><Input value={form.feature} onChange={e => setForm({ ...form, feature: e.target.value })} /></Field>
            <Field label="Page"><Input value={form.page} onChange={e => setForm({ ...form, page: e.target.value })} /></Field>
            <Field label="User Role"><Select value={form.user_role} options={USER_ROLES} onChange={v => setForm({ ...form, user_role: v })} /></Field>
            <Field label="Platform"><Select value={form.platform} options={PLATFORMS} onChange={v => setForm({ ...form, platform: v })} /></Field>
            <Field label="Browser"><Select value={form.browser} options={BROWSERS} onChange={v => setForm({ ...form, browser: v })} /></Field>
            <Field label="Device"><Input value={form.device} onChange={e => setForm({ ...form, device: e.target.value })} placeholder="iPhone 14, Galaxy Tab…" /></Field>
            <Field label="Priority"><Select value={form.priority} options={PRIORITIES} onChange={v => setForm({ ...form, priority: v })} /></Field>
            <Field label="Severity if Failed"><Select value={form.severity_if_failed} options={SEVERITIES} onChange={v => setForm({ ...form, severity_if_failed: v })} /></Field>
            <Field label="Test Plan"><Select value={form.test_plan_id || ''} options={['', ...plans.map(p => p.id)]} labels={['—', ...plans.map(p => p.test_plan_name)]} onChange={v => setForm({ ...form, test_plan_id: v })} /></Field>
            <div className="col-span-2"><Field label="Preconditions"><Textarea rows={2} value={form.preconditions} onChange={e => setForm({ ...form, preconditions: e.target.value })} /></Field></div>
            <div className="col-span-2"><Field label="Test Data"><Textarea rows={2} value={form.test_data} onChange={e => setForm({ ...form, test_data: e.target.value })} /></Field></div>
            <div className="col-span-2"><Field label="Test Steps"><Textarea rows={3} value={form.test_steps} onChange={e => setForm({ ...form, test_steps: e.target.value })} placeholder="1. Sign in as caregiver&#10;2. Click My Documents&#10;3. Click eye icon beside Driver License" /></Field></div>
            <div className="col-span-2"><Field label="Expected Result * (specific & measurable)"><Textarea rows={3} value={form.expected_result} onChange={e => setForm({ ...form, expected_result: e.target.value })} placeholder="The caregiver sees only their own documents. The eye icon opens the correct Driver License. Approve/Reject are hidden." /></Field></div>
            <Field label="Expected URL"><Input value={form.expected_url} onChange={e => setForm({ ...form, expected_url: e.target.value })} placeholder="/app/profile/documents" /></Field>
            <div className="col-span-2"><Field label="Notes"><Textarea rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></Field></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving || !form.test_case_name.trim() || !form.expected_result.trim()}>{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Field({ label, children }) { return <div><Label className="text-[11px] font-semibold text-gray-600">{label}</Label><div className="mt-1">{children}</div></div>; }
function Select({ value, options, labels, onChange }) {
  return <select value={value} onChange={e => onChange(e.target.value)} className="w-full h-9 rounded-md border border-gray-200 bg-white px-2 text-sm">
    {options.map((o, i) => <option key={o} value={o}>{labels ? labels[i] : o}</option>)}
  </select>;
}
function Spinner() { return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>; }
function Empty({ label }) { return <div className="text-center py-16 text-gray-400 text-sm">{label}</div>; }