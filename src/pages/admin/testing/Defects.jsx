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
import { DEFECT_STATUS, SEVERITY, PRIORITY } from '@/lib/testingUtils';

const STATUSES = Object.keys(DEFECT_STATUS);
const SEVERITIES = Object.keys(SEVERITY);
const PRIORITIES = Object.keys(PRIORITY);

export default function Defects() {
  const [defects, setDefects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank());
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState('');
  const [fSev, setFSev] = useState('All');
  const [fStatus, setFStatus] = useState('All');

  useEffect(() => { load(); }, []);
  function blank() {
    return { defect_id: '', defect_title: '', related_test_case_id: '', module: '', feature: '', description: '', expected_result: '', actual_result: '', steps_to_reproduce: '', severity: 'Medium', priority: 'Normal', environment: 'Staging', browser: '', device: '', error_message: '', assigned_developer: '', status: 'New', fix_version: '', resolution: '' };
  }
  async function load() {
    setLoading(true);
    const list = await api.entities.Defect.list('-created_date', 500).catch(() => []);
    setDefects(list || []); setLoading(false);
  }
  const filtered = useMemo(() => defects.filter(d =>
    (fSev === 'All' || d.severity === fSev) &&
    (fStatus === 'All' || d.status === fStatus) &&
    (!q || (d.defect_title || '').toLowerCase().includes(q.toLowerCase()) || (d.defect_id || '').toLowerCase().includes(q.toLowerCase()))
  ), [defects, fSev, fStatus, q]);

  function openNew() { setEditing(null); setForm(blank()); setOpen(true); }
  function openEdit(d) { setEditing(d); setForm({ ...d }); setOpen(true); }
  async function save() {
    if (!form.defect_title.trim()) return;
    setSaving(true);
    try {
      if (editing) await api.entities.Defect.update(editing.id, form);
      else await api.entities.Defect.create({ ...form, reported_date: new Date().toISOString() });
      setOpen(false); load();
    } finally { setSaving(false); }
  }
  async function remove(id) { if (!confirm('Delete this defect?')) return; await api.entities.Defect.delete(id); load(); }

  return (
    <>
      <AdminPageHeader title="Defects" subtitle="Every failed test creates a defect. A defect closes only after a successful retest.">
        <Button onClick={openNew} size="sm"><Plus className="w-4 h-4 mr-1" /> New Defect</Button>
      </AdminPageHeader>
      <TestingNav />
      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 absolute left-2.5 top-2.5 text-gray-400" />
            <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search defects…" className="pl-8" />
          </div>
          <Select value={fSev} options={['All', ...SEVERITIES]} onChange={setFSev} />
          <Select value={fStatus} options={['All', ...STATUSES]} onChange={setFStatus} />
        </div>
        {loading ? <Spinner /> : filtered.length === 0 ? <Empty label="No defects" /> : (
          <div className="space-y-2">
            {filtered.map(d => (
              <div key={d.id} className="bg-white rounded-xl border border-gray-200 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {d.defect_id && <span className="text-[10px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded">{d.defect_id}</span>}
                      <h3 className="font-bold text-gray-900 text-sm truncate">{d.defect_title}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${DEFECT_STATUS[d.status]}`}>{d.status}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${SEVERITY[d.severity]}`}>{d.severity}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${PRIORITY[d.priority]}`}>{d.priority}</span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">{d.module} · {d.feature || '—'} · Assigned: {d.assigned_developer || 'Unassigned'}</p>
                    {d.description && <p className="text-[11px] text-gray-600 mt-1 line-clamp-2">{d.description}</p>}
                    {d.retest_status && d.retest_status !== 'Pending' && <p className="text-[11px] mt-1"><span className="font-semibold text-gray-600">Retest:</span> <span className={d.retest_status.includes('Passed') ? 'text-green-600' : 'text-red-600'}>{d.retest_status}</span></p>}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button size="sm" variant="outline" onClick={() => openEdit(d)}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button size="sm" variant="outline" onClick={() => remove(d.id)}><Trash2 className="w-3.5 h-3.5 text-red-500" /></Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Edit Defect' : 'New Defect'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Defect ID"><Input value={form.defect_id} onChange={e => setForm({ ...form, defect_id: e.target.value })} /></Field>
            <Field label="Defect Title *"><Input value={form.defect_title} onChange={e => setForm({ ...form, defect_title: e.target.value })} /></Field>
            <Field label="Related Test Case ID"><Input value={form.related_test_case_id} onChange={e => setForm({ ...form, related_test_case_id: e.target.value })} /></Field>
            <Field label="Module"><Input value={form.module} onChange={e => setForm({ ...form, module: e.target.value })} /></Field>
            <Field label="Feature"><Input value={form.feature} onChange={e => setForm({ ...form, feature: e.target.value })} /></Field>
            <Field label="Environment"><Input value={form.environment} onChange={e => setForm({ ...form, environment: e.target.value })} /></Field>
            <Field label="Severity"><Select value={form.severity} options={SEVERITIES} onChange={v => setForm({ ...form, severity: v })} /></Field>
            <Field label="Priority"><Select value={form.priority} options={PRIORITIES} onChange={v => setForm({ ...form, priority: v })} /></Field>
            <Field label="Assigned Developer"><Input value={form.assigned_developer} onChange={e => setForm({ ...form, assigned_developer: e.target.value })} /></Field>
            <Field label="Status"><Select value={form.status} options={STATUSES} onChange={v => setForm({ ...form, status: v })} /></Field>
            <Field label="Browser"><Input value={form.browser} onChange={e => setForm({ ...form, browser: e.target.value })} /></Field>
            <Field label="Device"><Input value={form.device} onChange={e => setForm({ ...form, device: e.target.value })} /></Field>
            <Field label="Fix Version"><Input value={form.fix_version} onChange={e => setForm({ ...form, fix_version: e.target.value })} /></Field>
            <div className="col-span-2"><Field label="Description"><Textarea rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></Field></div>
            <div className="col-span-2"><Field label="Expected Result"><Textarea rows={2} value={form.expected_result} onChange={e => setForm({ ...form, expected_result: e.target.value })} /></Field></div>
            <div className="col-span-2"><Field label="Actual Result"><Textarea rows={2} value={form.actual_result} onChange={e => setForm({ ...form, actual_result: e.target.value })} /></Field></div>
            <div className="col-span-2"><Field label="Steps to Reproduce"><Textarea rows={3} value={form.steps_to_reproduce} onChange={e => setForm({ ...form, steps_to_reproduce: e.target.value })} /></Field></div>
            <div className="col-span-2"><Field label="Error Message"><Textarea rows={2} value={form.error_message} onChange={e => setForm({ ...form, error_message: e.target.value })} /></Field></div>
            <div className="col-span-2"><Field label="Resolution"><Textarea rows={2} value={form.resolution} onChange={e => setForm({ ...form, resolution: e.target.value })} /></Field></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving || !form.defect_title.trim()}>{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Field({ label, children }) { return <div><Label className="text-[11px] font-semibold text-gray-600">{label}</Label><div className="mt-1">{children}</div></div>; }
function Select({ value, options, onChange }) { return <select value={value} onChange={e => onChange(e.target.value)} className="w-full h-9 rounded-md border border-gray-200 bg-white px-2 text-sm">{options.map(o => <option key={o} value={o}>{o}</option>)}</select>; }
function Spinner() { return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>; }
function Empty({ label }) { return <div className="text-center py-16 text-gray-400 text-sm">{label}</div>; }