import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, StatusBadge, inputClass } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { MapPin, Plus, X, Building2 } from 'lucide-react';

const FACILITY_TYPES = ['Assisted Living', 'Skilled Nursing', 'Rehabilitation', 'Memory Care', 'Home Health', 'Hospice', 'Dialysis', 'Hospital', 'Long-Term Acute Care', 'Independent Living', 'Behavioral Health', 'Personal Care Home'];

export default function FacilityLocations() {
  const { toast } = useToast();
  const { facility, locations, reload } = useFacility();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', facility_type: 'Assisted Living', address: '', city: '', state: '', zip: '', phone: '', administrator: '', license_number: '' });

  const add = async () => {
    if (!form.name) { toast({ title: 'Name required', variant: 'destructive' }); return; }
    try {
      await api.entities.FacilityLocation.create({ organization_id: facility.id, organization_name: facility.display_name || facility.organization_name, ...form, status: 'draft' });
      setForm({ name: '', facility_type: 'Assisted Living', address: '', city: '', state: '', zip: '', phone: '', administrator: '', license_number: '' });
      setAdding(false);
      toast({ title: 'Location added' });
      reload();
    } catch (e) {
      toast({ title: 'Could not add', description: e.message, variant: 'destructive' });
    }
  };

  const remove = async (l) => {
    if (!confirm(`Remove ${l.name}?`)) return;
    await api.entities.FacilityLocation.update(l.id, { archived: true });
    reload();
    toast({ title: 'Location archived' });
  };

  if (!facility) return <Page><LoadingState /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Facility Locations" subtitle="Manage multiple locations under your organization."
        actions={<button onClick={() => setAdding(true)} className="px-3.5 py-2 bg-[#2E1A47] text-white rounded-lg font-semibold text-sm flex items-center gap-1.5"><Plus className="w-4 h-4" /> Add location</button>} />
      {adding && (
        <Card title="New Location" className="mb-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <input placeholder="Location name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className={inputClass} />
            <select value={form.facility_type} onChange={(e) => setForm((f) => ({ ...f, facility_type: e.target.value }))} className={inputClass}>{FACILITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
            <input placeholder="Address" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} className={inputClass} />
            <input placeholder="License #" value={form.license_number} onChange={(e) => setForm((f) => ({ ...f, license_number: e.target.value }))} className={inputClass} />
            <input placeholder="City" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} className={inputClass} />
            <input placeholder="State" value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))} className={inputClass} />
            <input placeholder="ZIP" value={form.zip} onChange={(e) => setForm((f) => ({ ...f, zip: e.target.value }))} className={inputClass} />
            <input placeholder="Phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className={inputClass} />
            <input placeholder="Administrator" value={form.administrator} onChange={(e) => setForm((f) => ({ ...f, administrator: e.target.value }))} className={inputClass} />
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={add} className="px-4 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-semibold">Save location</button>
            <button onClick={() => setAdding(false)} className="px-4 py-2 rounded-lg bg-white border border-[#E6E8EF] text-[#667085] text-sm font-semibold">Cancel</button>
          </div>
        </Card>
      )}
      {locations.length === 0 ? (
        <EmptyState icon={MapPin} title="No additional locations" message="Your main facility is your default location. Add more for multi-site scheduling." />
      ) : (
        <div className="space-y-2">
          {locations.map((l) => (
            <Card key={l.id}>
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#2E1A47]/10 flex items-center justify-center"><Building2 className="w-5 h-5 text-[#2E1A47]" /></div>
                  <div>
                    <p className="font-semibold text-[#172033]">{l.name}</p>
                    <p className="text-xs text-[#667085]">{l.facility_type} · {l.address}, {l.city}, {l.state}</p>
                    {l.license_number && <p className="text-xs text-[#667085]">License: {l.license_number}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={l.status} />
                  <button onClick={() => remove(l)} className="px-2 py-1.5 rounded-lg bg-red-50 text-[#D93045]"><X className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}