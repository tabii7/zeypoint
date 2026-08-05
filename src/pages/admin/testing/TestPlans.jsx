import React, { useEffect, useState } from 'react';
import { api } from '@/api/apiClient';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import TestingNav from '@/components/zeypoint/TestingNav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react';

const ENV = ['Development', 'Staging', 'Production', 'UAT'];
const STATUS = ['Draft', 'Ready', 'In Progress', 'Paused', 'Completed', 'Rejected', 'Approved for Release', 'Not Ready for Release'];
const APPROVAL = ['Pending', 'Approved', 'Rejected'];

export default function TestPlans() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank());
  const [saving, setSaving] = useState(false);

  useEffect(() => { load(); }, []);

  function blank() {
    return { test_plan_name: '', application_name: 'Duluth Care Connect', website_version: '', mobile_app_version: '', release_name: '', release_number: '', test_environment: 'Staging', start_date: '', end_date: '', test_manager: '', assigned_testers: '', modules_included: '', modules_excluded: '', testing_objectives: '', entry_criteria: '', exit_criteria: '', known_risks: '', status: 'Draft', approval_status: 'Pending' };
  }

  async function load() {
    setLoading(true);
    const list = await api.entities.TestPlan.list('-created_date', 200).catch(() => []);
    setPlans(list || []); setLoading(false);
  }

  function openNew() { setEditing(null); setForm(blank()); setOpen(true); }
  function openEdit(p) { setEditing(p); setForm({ ...p, assigned_testers: (p.assigned_testers || []).join(', '), modules_included: (p.modules_included || []).join(', '), modules_excluded: (p.modules_excluded || []).join(', ') }); setOpen(true); }

  async function save() {
    if (!form.test_plan_name.trim()) return;
    setSaving(true);
    const payload = {
      ...form,
      assigned_testers: splitList(form.assigned_testers),
      modules_included: splitList(form.modules_included),
      modules_excluded: splitList(form.modules_excluded),
    };
    try {
      if (editing) await api.entities.TestPlan.update(editing.id, payload);
      else await api.entities.TestPlan.create(payload);
      setOpen(false); load();
    } finally { setSaving(false); }
  }

  async function remove(id) { if (!confirm('Delete this test plan?')) return; await api.entities.TestPlan.delete(id); load(); }

  return (
    <>
      <AdminPageHeader title="Test Plans" subtitle="A test plan for every major release or update.">
        <Button onClick={openNew} size="sm"><Plus className="w-4 h-4 mr-1" /> New Plan</Button>
      </AdminPageHeader>
      <TestingNav />
      <div className="p-4">
        {loading ? <Spinner /> : plans.length === 0 ? <Empty label="No test plans yet" /> : (
          <div className="space-y-3">
            {plans.map(p => (
              <div key={p.id} className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-gray-900">{p.test_plan_name}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${statusColor(p.status)}`}>{p.status}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${p.approval_status === 'Approved' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{p.approval_status}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{p.application_name} · {p.release_name || '—'} {p.release_number ? `(${p.release_number})` : ''}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[11px] text-gray-500">
                      <span>Env: <b className="text-gray-700">{p.test_environment}</b></span>
                      <span>Web: <b className="text-gray-700">{p.website_version || '—'}</b></span>
                      <span>Mobile: <b className="text-gray-700">{p.mobile_app_version || '—'}</b></span>
                      <span>Manager: <b className="text-gray-700">{p.test_manager || '—'}</b></span>
                      <span>{p.start_date || '—'} → {p.end_date || '—'}</span>
                    </div>
                    {(p.modules_included || []).length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {(p.modules_included || []).map(m => <span key={m} className="px-1.5 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] rounded font-medium">{m}</span>)}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button size="sm" variant="outline" onClick={() => openEdit(p)}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button size="sm" variant="outline" onClick={() => remove(p.id)}><Trash2 className="w-3.5 h-3.5 text-red-500" /></Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Edit Test Plan' : 'New Test Plan'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Test Plan Name *"><Input value={form.test_plan_name} onChange={e => setForm({ ...form, test_plan_name: e.target.value })} /></Field>
            <Field label="Application Name"><Input value={form.application_name} onChange={e => setForm({ ...form, application_name: e.target.value })} /></Field>
            <Field label="Website Version"><Input value={form.website_version} onChange={e => setForm({ ...form, website_version: e.target.value })} /></Field>
            <Field label="Mobile App Version"><Input value={form.mobile_app_version} onChange={e => setForm({ ...form, mobile_app_version: e.target.value })} /></Field>
            <Field label="Release Name"><Input value={form.release_name} onChange={e => setForm({ ...form, release_name: e.target.value })} /></Field>
            <Field label="Release Number"><Input value={form.release_number} onChange={e => setForm({ ...form, release_number: e.target.value })} /></Field>
            <Field label="Test Environment"><Select value={form.test_environment} options={ENV} onChange={v => setForm({ ...form, test_environment: v })} /></Field>
            <Field label="Test Manager"><Input value={form.test_manager} onChange={e => setForm({ ...form, test_manager: e.target.value })} /></Field>
            <Field label="Start Date"><Input type="date" value={form.start_date || ''} onChange={e => setForm({ ...form, start_date: e.target.value })} /></Field>
            <Field label="End Date"><Input type="date" value={form.end_date || ''} onChange={e => setForm({ ...form, end_date: e.target.value })} /></Field>
            <Field label="Assigned Testers (comma separated)"><Input value={form.assigned_testers} onChange={e => setForm({ ...form, assigned_testers: e.target.value })} placeholder="Jane, Mike" /></Field>
            <Field label="Modules Included (comma separated)"><Input value={form.modules_included} onChange={e => setForm({ ...form, modules_included: e.target.value })} placeholder="Login, Documents, Payroll" /></Field>
            <Field label="Modules Excluded (comma separated)"><Input value={form.modules_excluded} onChange={e => setForm({ ...form, modules_excluded: e.target.value })} /></Field>
            <Field label="Status"><Select value={form.status} options={STATUS} onChange={v => setForm({ ...form, status: v })} /></Field>
            <Field label="Approval Status"><Select value={form.approval_status} options={APPROVAL} onChange={v => setForm({ ...form, approval_status: v })} /></Field>
            <div className="col-span-2"><Field label="Testing Objectives"><Textarea rows={2} value={form.testing_objectives} onChange={e => setForm({ ...form, testing_objectives: e.target.value })} /></Field></div>
            <div className="col-span-2"><Field label="Entry Criteria"><Textarea rows={2} value={form.entry_criteria} onChange={e => setForm({ ...form, entry_criteria: e.target.value })} /></Field></div>
            <div className="col-span-2"><Field label="Exit Criteria"><Textarea rows={2} value={form.exit_criteria} onChange={e => setForm({ ...form, exit_criteria: e.target.value })} /></Field></div>
            <div className="col-span-2"><Field label="Known Risks"><Textarea rows={2} value={form.known_risks} onChange={e => setForm({ ...form, known_risks: e.target.value })} /></Field></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving || !form.test_plan_name.trim()}>{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function splitList(s) { return (s || '').split(',').map(x => x.trim()).filter(Boolean); }
function statusColor(s) { return { Draft: 'bg-gray-100 text-gray-600', Ready: 'bg-blue-100 text-blue-700', 'In Progress': 'bg-amber-100 text-amber-700', Paused: 'bg-gray-100 text-gray-600', Completed: 'bg-green-100 text-green-700', Rejected: 'bg-red-100 text-red-700', 'Approved for Release': 'bg-emerald-100 text-emerald-700', 'Not Ready for Release': 'bg-red-100 text-red-700' }[s] || 'bg-gray-100'; }
function Field({ label, children }) { return <div><Label className="text-[11px] font-semibold text-gray-600">{label}</Label><div className="mt-1">{children}</div></div>; }
function Select({ value, options, onChange }) { return <select value={value} onChange={e => onChange(e.target.value)} className="w-full h-9 rounded-md border border-gray-200 bg-white px-2 text-sm">{options.map(o => <option key={o} value={o}>{o}</option>)}</select>; }
function Spinner() { return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>; }
function Empty({ label }) { return <div className="text-center py-16 text-gray-400 text-sm">{label}</div>; }