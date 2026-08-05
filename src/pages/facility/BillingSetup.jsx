import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, inputClass } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { CreditCard, AlertCircle, Check, Loader2 } from 'lucide-react';

export default function BillingSetup() {
  const { toast } = useToast();
  const { facility, org } = useFacility();
  const [form, setForm] = useState({ billing_contact_name: '', billing_contact_email: '', billing_address: '', phone: '', email: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (facility) setForm({ billing_contact_name: facility.billing_contact || '', billing_contact_email: facility.email || '', billing_address: facility.address || '', phone: facility.phone || '', email: facility.email || '' });
  }, [facility]);

  const save = async () => {
    setSaving(true);
    try {
      await api.entities.Facility.update(facility.id, { billing_contact: form.billing_contact_name, email: form.email, phone: form.phone, address: form.billing_address });
      if (org) await api.entities.FacilityOrganization.update(org.id, { billing_contact_name: form.billing_contact_name, billing_contact_email: form.billing_contact_email, billing_address: form.billing_address });
      toast({ title: 'Billing details saved' });
    } catch (e) {
      toast({ title: 'Save failed', description: e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  if (!facility) return <Page><LoadingState /></Page>;

  return (
    <Page max="max-w-3xl">
      <PageHeader title="Billing Setup" subtitle="Billing contacts and payment integration status." />
      <div className="mb-5 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-[#B45309] flex items-start gap-2">
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Payment integration not connected</p>
          <p className="text-amber-700">We never collect raw bank or card numbers directly. Payouts are disabled and labeled "Requires payment setup" until a marketplace payout provider is connected and tested.</p>
        </div>
      </div>
      <Card title="Billing Contact">
        <div className="grid sm:grid-cols-2 gap-3">
          <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Billing contact name</label><input value={form.billing_contact_name} onChange={(e) => setForm((f) => ({ ...f, billing_contact_name: e.target.value }))} className={inputClass} /></div>
          <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Billing email</label><input value={form.billing_contact_email} onChange={(e) => setForm((f) => ({ ...f, billing_contact_email: e.target.value }))} className={inputClass} /></div>
          <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Billing address</label><input value={form.billing_address} onChange={(e) => setForm((f) => ({ ...f, billing_address: e.target.value }))} className={inputClass} /></div>
          <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Phone</label><input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className={inputClass} /></div>
        </div>
        <button onClick={save} disabled={saving} className="mt-4 px-5 py-2.5 rounded-xl bg-[#2E1A47] text-white font-semibold text-sm flex items-center gap-2 disabled:opacity-50">
          {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : <><Check className="w-4 h-4" /> Save billing details</>}
        </button>
      </Card>
      <Card title="Payment Integration" className="mt-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center"><CreditCard className="w-5 h-5 text-gray-400" /></div>
          <div><p className="font-semibold text-[#172033]">No processor connected</p><p className="text-xs text-[#667085]">Connect Stripe Connect or an approved marketplace provider to enable invoice payment and caregiver payouts.</p></div>
        </div>
      </Card>
    </Page>
  );
}