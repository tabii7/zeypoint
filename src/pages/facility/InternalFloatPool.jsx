import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, inputClass } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { UsersRound, Plus, X, Loader2, Info } from 'lucide-react';

export default function InternalFloatPool() {
  const { toast } = useToast();
  const { facility } = useFacility();
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ first_name: '', last_name: '', role: 'CNA', phone: '', email: '', notes: '' });

  const load = async () => {
    if (!facility) return;
    try {
      const w = await api.entities.InternalWorker.filter({ facility_id: facility.id }).catch(() => []);
      setWorkers(w || []);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [facility]);

  const add = async () => {
    if (!form.first_name || !form.last_name) { toast({ title: 'Name is required', variant: 'destructive' }); return; }
    try {
      await api.entities.InternalWorker.create({ organization_id: facility.id, facility_id: facility.id, ...form, internal_only: true, active: true });
      setForm({ first_name: '', last_name: '', role: 'CNA', phone: '', email: '', notes: '' });
      setAdding(false);
      toast({ title: 'Internal staff added', description: 'Invite-only. No marketplace payout records are created.' });
      await load();
    } catch (e) {
      toast({ title: 'Could not add', description: e.message, variant: 'destructive' });
    }
  };

  const remove = async (w) => {
    await api.entities.InternalWorker.delete(w.id);
    setWorkers((p) => p.filter((x) => x.id !== w.id));
  };

  if (loading) return <Page><LoadingState label="Loading float pool…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Internal Float Pool" subtitle="Your own staff roster, separate from the external marketplace."
        actions={<button onClick={() => setAdding(true)} className="px-3.5 py-2 bg-[#2E1A47] text-white rounded-lg font-semibold text-sm flex items-center gap-1.5"><Plus className="w-4 h-4" /> Add staff</button>} />

      <div className="mb-4 p-3 rounded-xl bg-[#F7F5FB] text-xs text-[#667085] flex items-start gap-2">
        <Info className="w-4 h-4 mt-0.5 shrink-0" />
        Internal workers are invite-only and do not receive marketplace payout records unless explicitly configured for a paid shift.
      </div>

      {adding && (
        <Card title="Add Internal Staff" className="mb-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <input placeholder="First name" value={form.first_name} onChange={(e) => setForm((f) => ({ ...f, first_name: e.target.value }))} className={inputClass} />
            <input placeholder="Last name" value={form.last_name} onChange={(e) => setForm((f) => ({ ...f, last_name: e.target.value }))} className={inputClass} />
            <input placeholder="Phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className={inputClass} />
            <input placeholder="Email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className={inputClass} />
            <select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} className={inputClass}>
              {['PCA', 'CNA', 'CMA', 'LPN', 'LVN', 'RN', 'Caregiver'].map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <input placeholder="Notes" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className={inputClass} />
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={add} className="px-4 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-semibold">Add to pool</button>
            <button onClick={() => setAdding(false)} className="px-4 py-2 rounded-lg bg-white border border-[#E6E8EF] text-[#667085] text-sm font-semibold">Cancel</button>
          </div>
        </Card>
      )}

      {workers.length === 0 ? (
        <EmptyState icon={UsersRound} title="No internal staff yet" message="Add your own staff to offer shifts invite-first, before escalating to the marketplace." />
      ) : (
        <div className="space-y-2">
          {workers.map((w) => (
            <div key={w.id} className="flex items-center justify-between p-3 rounded-xl bg-white border border-[#E6E8EF]">
              <div><p className="font-semibold text-[#172033]">{w.first_name} {w.last_name}</p><p className="text-xs text-[#667085]">{w.role} · {w.phone || w.email || 'No contact'}</p></div>
              <button onClick={() => remove(w)} className="px-3 py-1.5 rounded-lg bg-red-50 text-[#D93045] text-xs font-semibold flex items-center gap-1"><X className="w-3.5 h-3.5" /> Remove</button>
            </div>
          ))}
        </div>
      )}
    </Page>
  );
}