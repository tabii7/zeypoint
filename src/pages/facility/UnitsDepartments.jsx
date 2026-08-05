import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, inputClass } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { Boxes, Plus, X } from 'lucide-react';

export default function UnitsDepartments() {
  const { toast } = useToast();
  const { facility, locations } = useFacility();
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ location_id: '', name: '', floor: '' });

  const load = async () => {
    if (!facility) return;
    try {
      const u = await api.entities.FacilityUnit.filter({ organization_id: facility.id }).catch(() => []);
      setUnits(u || []);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [facility]);

  const add = async () => {
    if (!form.name || !form.location_id) { toast({ title: 'Location and name required', variant: 'destructive' }); return; }
    try {
      const loc = locations.find((l) => l.id === form.location_id);
      await api.entities.FacilityUnit.create({ organization_id: facility.id, location_id: form.location_id, location_name: loc?.name || '', name: form.name, floor: form.floor, active: true });
      setForm({ location_id: '', name: '', floor: '' });
      setAdding(false);
      toast({ title: 'Unit added' });
      await load();
    } catch (e) {
      toast({ title: 'Could not add', description: e.message, variant: 'destructive' });
    }
  };

  const remove = async (u) => {
    await api.entities.FacilityUnit.update(u.id, { active: false });
    setUnits((p) => p.filter((x) => x.id !== u.id));
  };

  if (loading) return <Page><LoadingState label="Loading units…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Units & Departments" subtitle="Organize your facility into units linked to locations."
        actions={<button onClick={() => setAdding(true)} className="px-3.5 py-2 bg-[#2E1A47] text-white rounded-lg font-semibold text-sm flex items-center gap-1.5"><Plus className="w-4 h-4" /> Add unit</button>} />
      {adding && (
        <Card title="New Unit" className="mb-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <select value={form.location_id} onChange={(e) => setForm((f) => ({ ...f, location_id: e.target.value }))} className={inputClass}>
              <option value="">Select location</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              <option value={facility?.id}>Main facility</option>
            </select>
            <input placeholder="Unit name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className={inputClass} />
            <input placeholder="Floor (optional)" value={form.floor} onChange={(e) => setForm((f) => ({ ...f, floor: e.target.value }))} className={inputClass} />
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={add} className="px-4 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-semibold">Save</button>
            <button onClick={() => setAdding(false)} className="px-4 py-2 rounded-lg bg-white border border-[#E6E8EF] text-[#667085] text-sm font-semibold">Cancel</button>
          </div>
        </Card>
      )}
      {units.length === 0 ? (
        <EmptyState icon={Boxes} title="No units defined" message="Add units like Memory Care, Med-Surg or Rehab to organize shifts by department." />
      ) : (
        <div className="space-y-2">
          {units.map((u) => (
            <div key={u.id} className="flex items-center justify-between p-3 rounded-xl bg-white border border-[#E6E8EF]">
              <div><p className="font-semibold text-[#172033]">{u.name}</p><p className="text-xs text-[#667085]">{u.location_name || 'Main'} {u.floor ? `· Floor ${u.floor}` : ''}</p></div>
              <button onClick={() => remove(u)} className="px-3 py-1.5 rounded-lg bg-red-50 text-[#D93045] text-xs font-semibold flex items-center gap-1"><X className="w-3.5 h-3.5" /></button>
            </div>
          ))}
        </div>
      )}
    </Page>
  );
}