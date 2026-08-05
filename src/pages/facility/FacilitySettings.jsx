import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { Building2, Check, Loader2, Camera } from 'lucide-react';
import { US_STATES } from '@/lib/usStates';
import { useToast } from '@/components/ui/use-toast';

const FACILITY_TYPES = ['Assisted Living', 'Skilled Nursing', 'Rehabilitation', 'Memory Care', 'Home Health', 'Hospice', 'Dialysis', 'Hospital', 'Long-Term Acute Care', 'Independent Living', 'Behavioral Health', 'Personal Care Home'];

export default function FacilitySettings() {
  const { toast } = useToast();
  const [facility, setFacility] = useState(null);
  const [saving, setSaving] = useState(false);
  const [me, setMe] = useState(null);
  const [mgrForm, setMgrForm] = useState({ phone: '', profile_photo: '' });
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savingMgr, setSavingMgr] = useState(false);
  const [form, setForm] = useState({
    organization_name: '',
    display_name: '',
    facility_type: 'Assisted Living',
    license_number: '',
    license_state: 'OR',
    address: '',
    city: '',
    state: 'OR',
    county: '',
    zip: '',
    phone: '',
    email: '',
    website: '',
    administrator: '',
    director_of_nursing: '',
    staffing_contact: '',
    number_of_beds: '',
    parking_info: '',
    entry_instructions: '',
    dress_code: '',
    photo_url: '',
  });

  useEffect(() => {
    (async () => {
      try {
        const meUser = await api.auth.me();
        setMe(meUser);
        setMgrForm({ phone: meUser?.phone || '', profile_photo: meUser?.profile_photo || '' });
        const facs = await api.entities.Facility.filter({ created_by_id: meUser.id });
        if (facs[0]) {
          setFacility(facs[0]);
          setForm(f => ({ ...f, ...facs[0], number_of_beds: facs[0].number_of_beds || '' }));
        }
      } catch (e) {}
    })();
  }, []);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const save = async () => {
    if (!form.organization_name) {
      toast({ title: 'Organization name is required', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, number_of_beds: form.number_of_beds ? Number(form.number_of_beds) : undefined, status: facility ? facility.status : 'pending' };
      if (facility) {
        await api.entities.Facility.update(facility.id, payload);
      } else {
        const created = await api.entities.Facility.create(payload);
        setFacility(created);
      }
      toast({ title: 'Facility saved', description: 'Your facility profile has been updated.' });
    } catch (e) {
      toast({ title: 'Save failed', description: e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const saveMgr = async () => {
    setSavingMgr(true);
    try {
      await api.auth.updateMe({ phone: mgrForm.phone, profile_photo: mgrForm.profile_photo });
      toast({ title: 'Your profile saved' });
    } catch (e) {
      toast({ title: 'Save failed', description: e.message, variant: 'destructive' });
    } finally {
      setSavingMgr(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
      <div className="mb-6 flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#2E1A47]/10 flex items-center justify-center"><Building2 className="w-6 h-6 text-[#2E1A47]" /></div>
        <div>
          <h1 className="text-2xl font-extrabold text-[#172033]">Facility Profile</h1>
          <p className="text-sm text-[#667085]">{facility ? `Status: ${facility.status}` : 'Set up your facility to start posting shifts'}</p>
        </div>
      </div>

      <div className="space-y-5">
        <Section title="Your Profile">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#2E1A47] to-[#0288D1] flex items-center justify-center text-white text-xl font-bold overflow-hidden">
                {mgrForm.profile_photo
                  ? <img src={mgrForm.profile_photo} alt="profile" className="w-full h-full object-cover" />
                  : (me?.full_name || 'U')[0]}
              </div>
              <label className={`absolute bottom-0 right-0 w-6 h-6 bg-[#0288D1] rounded-full flex items-center justify-center border-2 border-white cursor-pointer ${uploadingPhoto ? 'opacity-60' : ''}`}>
                {uploadingPhoto ? <Loader2 className="w-3 h-3 text-white animate-spin" /> : <Camera className="w-3 h-3 text-white" />}
                <input type="file" accept="image/*" className="hidden" disabled={uploadingPhoto} onChange={async (e) => {
                  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
                  setUploadingPhoto(true);
                  try {
                    const { file_url } = await api.integrations.Core.UploadFile({ file: f });
                    setMgrForm(p => ({ ...p, profile_photo: file_url }));
                  } catch (err) {
                    toast({ title: 'Upload failed', variant: 'destructive' });
                  } finally { setUploadingPhoto(false); }
                }} />
              </label>
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-[#172033]">{me?.full_name || '—'}</p>
              <p className="text-xs text-[#667085]">{me?.email || '—'}</p>
              <p className="text-[11px] text-[#667085] mt-0.5">Your name and email come from your login. Add a photo and a direct phone line so caregivers can reach you.</p>
            </div>
          </div>
          <Field label="Phone (your direct line)">
            <input value={mgrForm.phone} onChange={e => setMgrForm(f => ({ ...f, phone: e.target.value }))} className="input" placeholder="(470) 555-1234" />
          </Field>
          <button onClick={saveMgr} disabled={savingMgr} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0288D1] hover:bg-[#5BC4F0] text-white text-sm font-semibold disabled:opacity-50">
            {savingMgr ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : <><Check className="w-4 h-4" /> Save Your Profile</>}
          </button>
        </Section>

        <Section title="Branding">
          <p className="text-xs text-[#667085]">Upload your facility logo so caregivers and agencies can recognize you by logo and name across ZEYPOINT.</p>
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl border border-[#E6E8EF] bg-[#F7F5FB] flex items-center justify-center overflow-hidden shrink-0">
              {form.photo_url
                ? <img src={form.photo_url} alt="Facility logo" className="w-full h-full object-cover" />
                : <Building2 className="w-8 h-8 text-[#2E1A47]/40" />}
            </div>
            <div className="flex-1">
              <label className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0288D1] hover:bg-[#5BC4F0] text-white text-sm font-semibold cursor-pointer disabled:opacity-50 ${uploadingLogo ? 'opacity-60' : ''}`}>
                {uploadingLogo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                {form.photo_url ? 'Change logo' : 'Upload logo'}
                <input type="file" accept="image/*" className="hidden" disabled={uploadingLogo} onChange={async (e) => {
                  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
                  setUploadingLogo(true);
                  try {
                    const { file_url } = await api.integrations.Core.UploadFile({ file: f });
                    setForm(p => ({ ...p, photo_url: file_url }));
                  } catch (err) {
                    toast({ title: 'Upload failed', variant: 'destructive' });
                  } finally { setUploadingLogo(false); }
                }} />
              </label>
              {form.photo_url && (
                <button onClick={() => setForm(p => ({ ...p, photo_url: '' }))} className="ml-2 text-xs text-[#D93045] font-semibold">Remove</button>
              )}
              <p className="text-[11px] text-[#667085] mt-1.5">PNG or JPG. Square works best. Saved with your facility profile.</p>
            </div>
          </div>
        </Section>

        <Section title="Organization">
          <Field label="Organization name *">
            <input value={form.organization_name} onChange={e => set('organization_name', e.target.value)} className="input" placeholder="Legal business name" />
          </Field>
          <Field label="Display name">
            <input value={form.display_name} onChange={e => set('display_name', e.target.value)} className="input" placeholder="Name shown to caregivers" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Facility type">
              <select value={form.facility_type} onChange={e => set('facility_type', e.target.value)} className="input">
                {FACILITY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Number of beds">
              <input type="number" value={form.number_of_beds} onChange={e => set('number_of_beds', e.target.value)} className="input" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="License number">
              <input value={form.license_number} onChange={e => set('license_number', e.target.value)} className="input" />
            </Field>
            <Field label="License state">
              <select value={form.license_state} onChange={e => set('license_state', e.target.value)} className="input">
                {US_STATES.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
              </select>
            </Field>
          </div>
        </Section>

        <Section title="Location">
          <Field label="Street address">
            <input value={form.address} onChange={e => set('address', e.target.value)} className="input" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="City"><input value={form.city} onChange={e => set('city', e.target.value)} className="input" /></Field>
            <Field label="State">
              <select value={form.state} onChange={e => set('state', e.target.value)} className="input">
                {US_STATES.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="County"><input value={form.county} onChange={e => set('county', e.target.value)} className="input" /></Field>
            <Field label="ZIP"><input value={form.zip} onChange={e => set('zip', e.target.value)} className="input" /></Field>
          </div>
        </Section>

        <Section title="Contact">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone"><input value={form.phone} onChange={e => set('phone', e.target.value)} className="input" /></Field>
            <Field label="Email"><input value={form.email} onChange={e => set('email', e.target.value)} className="input" /></Field>
          </div>
          <Field label="Website"><input value={form.website} onChange={e => set('website', e.target.value)} className="input" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Administrator"><input value={form.administrator} onChange={e => set('administrator', e.target.value)} className="input" /></Field>
            <Field label="Director of Nursing"><input value={form.director_of_nursing} onChange={e => set('director_of_nursing', e.target.value)} className="input" /></Field>
          </div>
          <Field label="Staffing contact"><input value={form.staffing_contact} onChange={e => set('staffing_contact', e.target.value)} className="input" /></Field>
        </Section>

        <Section title="Caregiver Instructions">
          <Field label="Parking info"><input value={form.parking_info} onChange={e => set('parking_info', e.target.value)} className="input" /></Field>
          <Field label="Entry instructions"><input value={form.entry_instructions} onChange={e => set('entry_instructions', e.target.value)} className="input" /></Field>
          <Field label="Dress code"><input value={form.dress_code} onChange={e => set('dress_code', e.target.value)} className="input" /></Field>
        </Section>

        <button onClick={save} disabled={saving} className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#2E1A47] hover:bg-[#5A2AA8] text-white font-semibold disabled:opacity-50">
          {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : <><Check className="w-4 h-4" /> Save Facility Profile</>}
        </button>
      </div>

      <style>{`
        .input { width: 100%; padding: 0.625rem 0.75rem; border-radius: 0.625rem; border: 1px solid #E6E8EF; background: white; font-size: 0.875rem; color: #172033; }
        .input:focus { outline: none; box-shadow: 0 0 0 2px rgba(63,22,125,0.15); border-color: #2E1A47; }
      `}</style>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-[#E6E8EF] p-5">
      <h2 className="font-bold text-[#172033] mb-4">{title}</h2>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#667085] mb-1.5">{label}</label>
      {children}
    </div>
  );
}