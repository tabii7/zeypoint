import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { Loader2, Check, ArrowRight, ArrowLeft, Building2, MapPin, Phone, UploadCloud, FileText, X } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
import { useIsMobile } from '@/hooks/use-mobile';
import DesktopOnlyNotice from '@/components/zeypoint/DesktopOnlyNotice';
import { US_STATES, COUNTIES_BY_STATE } from '@/lib/usStates';
import { useToast } from '@/components/ui/use-toast';

const FACILITY_TYPES = ['Assisted Living', 'Skilled Nursing', 'Rehabilitation', 'Memory Care', 'Home Health', 'Hospice', 'Dialysis', 'Hospital', 'Long-Term Acute Care', 'Independent Living', 'Behavioral Health', 'Personal Care Home'];

const NAVY = '#2E1A47';
const ORANGE = '#0288D1';

const EMPTY = {
  organization_name: '',
  display_name: '',
  facility_type: 'Assisted Living',
  license_number: '',
  license_state: 'GA',
  address: '',
  city: '',
  state: 'GA',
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
};

export default function FacilitySetup() {
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [step, setStep] = useState(0);
  const [facility, setFacility] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [docs, setDocs] = useState({ license: null, insurance: null, w9: null, ein_proof: null });
  const [uploading, setUploading] = useState(null);

  const REQUIRED_DOCS = [
    { category: 'license', label: 'Business License', required: true, hint: 'Active state healthcare license' },
    { category: 'insurance', label: 'Certificate of Insurance', required: true, hint: 'General + professional liability' },
    { category: 'w9', label: 'W-9 Tax Form', required: true, hint: 'Signed current W-9' },
    { category: 'ein_proof', label: 'EIN / IRS Letter', required: false, hint: 'Optional verification' },
  ];

  useEffect(() => {
    (async () => {
      try {
        const me = await api.auth.me();
        if (me?.email && !form.email) setForm(f => ({ ...f, email: me.email }));
        const facs = await api.entities.Facility.filter({ created_by_id: me.id });
        if (facs[0]) {
          setFacility(facs[0]);
          const loaded = Object.fromEntries(
            Object.entries(facs[0]).map(([k, v]) => [k, v == null ? '' : v])
          );
          setForm(f => ({ ...f, ...loaded, number_of_beds: facs[0].number_of_beds || '' }));
          try {
            const existing = await api.entities.FacilityDocument.filter({ organization_id: facs[0].id });
            const docMap = {};
            (existing || []).forEach((d) => { if (d.category && d.file_url) docMap[d.category] = { file_url: d.file_url, name: d.name }; });
            setDocs(prev => ({ ...prev, ...docMap }));
          } catch {}
        }
      } catch {}
    })();
  }, []);

  const handleFile = async (category, file) => {
    if (!file) return;
    setUploading(category);
    try {
      const { file_url } = await api.integrations.Core.UploadFile({ file });
      setDocs(prev => ({ ...prev, [category]: { file_url, name: file.name } }));
    } catch (e) {
      toast({ title: 'Upload failed', description: e.message, variant: 'destructive' });
    } finally {
      setUploading(null);
    }
  };

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const canNext0 = (form.organization_name || '').trim() && form.facility_type;
  const canNext1 = (form.address || '').trim() && (form.city || '').trim() && form.state;
  const canNext2 = (form.phone || '').trim() && (form.email || '').trim();
  const canNext3 = REQUIRED_DOCS.filter(d => d.required).every(d => docs[d.category]);

  const finish = async () => {
    if (!canNext0 || !canNext1 || !canNext2) {
      toast({ title: 'Please complete the required fields', variant: 'destructive' });
      return;
    }
    const missing = REQUIRED_DOCS.filter(d => d.required && !docs[d.category]);
    if (missing.length) {
      toast({ title: 'Upload required documents', description: missing.map(m => m.label).join(', '), variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const keepActive = facility?.status === 'active';
      const payload = {
        ...form,
        organization_name: (form.organization_name || '').trim(),
        display_name: (form.display_name || form.organization_name || '').trim(),
        number_of_beds: form.number_of_beds ? Number(form.number_of_beds) : undefined,
        latitude: form.latitude ? Number(form.latitude) : undefined,
        longitude: form.longitude ? Number(form.longitude) : undefined,
        status: keepActive ? 'active' : 'under_review',
        verified: keepActive ? facility.verified : false,
        rejection_reason: '',
      };
      if (!keepActive) payload.submitted_for_review_at = new Date().toISOString();

      let facId = facility?.id;
      if (facility) {
        await api.entities.Facility.update(facility.id, payload);
      } else {
        const created = await api.entities.Facility.create(payload);
        facId = created.id;
        setFacility(created);
      }

      // Refresh documents (replace existing to avoid duplicates)
      try { await api.entities.FacilityDocument.deleteMany({ organization_id: facId }); } catch {}
      const me = await api.auth.me();
      const docEntries = Object.entries(docs).filter(([, v]) => v && v.file_url);
      await Promise.all(docEntries.map(([cat, v]) => api.entities.FacilityDocument.create({
        organization_id: facId,
        name: v.name,
        category: cat,
        file_url: v.file_url,
        status: 'pending',
        uploaded_by: me?.id,
        uploaded_at: new Date().toISOString(),
      })));

      toast({ title: keepActive ? 'Facility updated' : 'Application submitted', description: keepActive ? 'Your profile has been updated.' : 'Your facility is pending admin approval.' });
      window.location.href = '/facility';
    } catch (e) {
      toast({ title: 'Could not save facility', description: e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const steps = [
    { title: 'Tell us about your facility', sub: 'This is how caregivers will see you.', icon: Building2 },
    { title: 'Where are you located?', sub: 'Caregivers need to know where to report.', icon: MapPin },
    { title: 'How can we reach you?', sub: 'Contact details for shift coordination.', icon: Phone },
    { title: 'Upload business documents', sub: 'We verify these before activating your account.', icon: UploadCloud },
  ];

  if (isMobile) return <DesktopOnlyNotice />;
  return (
    <div className="min-h-screen flex flex-col bg-white max-w-md mx-auto">
      <div className="px-6 pt-8 pb-4">
        <ZeypointLogo variant="full" />
      </div>

      <div className="px-6">
        <div className="flex gap-2 mb-6">
          {steps.map((_, i) => (
            <div key={i} className="h-1.5 flex-1 rounded-full" style={i <= step ? { backgroundColor: ORANGE } : { backgroundColor: '#E5E7EB' }} />
          ))}
        </div>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${ORANGE}1A` }}>
            {(() => { const Icon = steps[step].icon; return <Icon className="w-5 h-5" style={{ color: ORANGE }} />; })()}
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight" style={{ color: NAVY }}>{steps[step].title}</h1>
            <p className="text-sm text-gray-600">{steps[step].sub}</p>
          </div>
        </div>
      </div>

      <div className="flex-1 px-6 py-6 space-y-4">
        {step === 0 && (
          <>
            <Field label="Organization name *">
              <input className="zey-input" value={form.organization_name} onChange={e => set('organization_name', e.target.value)} placeholder="Legal business name" />
            </Field>
            <Field label="Display name">
              <input className="zey-input" value={form.display_name} onChange={e => set('display_name', e.target.value)} placeholder="Name shown to caregivers" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Facility type *">
                <select className="zey-input" value={form.facility_type} onChange={e => set('facility_type', e.target.value)}>
                  {FACILITY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Number of beds">
                <input type="number" className="zey-input" value={form.number_of_beds} onChange={e => set('number_of_beds', e.target.value)} placeholder="0" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="License number">
                <input className="zey-input" value={form.license_number} onChange={e => set('license_number', e.target.value)} />
              </Field>
              <Field label="License state">
                <select className="zey-input" value={form.license_state} onChange={e => set('license_state', e.target.value)}>
                  {US_STATES.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
                </select>
              </Field>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <Field label="Street address *">
              <input className="zey-input" value={form.address} onChange={e => set('address', e.target.value)} placeholder="123 Main St" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="City *">
                <input className="zey-input" value={form.city} onChange={e => set('city', e.target.value)} placeholder="Atlanta" />
              </Field>
              <Field label="State *">
                <select className="zey-input" value={form.state} onChange={e => {
                  const newState = e.target.value;
                  setForm(f => ({ ...f, state: newState, county: COUNTIES_BY_STATE[newState] && !COUNTIES_BY_STATE[newState].includes(f.county) ? '' : f.county }));
                }}>
                  {US_STATES.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="County">
                {COUNTIES_BY_STATE[form.state] ? (
                  <select className="zey-input" value={form.county} onChange={e => set('county', e.target.value)}>
                    <option value="">Select county</option>
                    {COUNTIES_BY_STATE[form.state].map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                ) : (
                  <input className="zey-input" value={form.county} onChange={e => set('county', e.target.value)} />
                )}
              </Field>
              <Field label="ZIP">
                <input className="zey-input" value={form.zip} onChange={e => set('zip', e.target.value)} placeholder="30303" />
              </Field>
            </div>
            <Field label="Parking info">
              <input className="zey-input" value={form.parking_info} onChange={e => set('parking_info', e.target.value)} placeholder="Free lot on site" />
            </Field>
            <Field label="Entry instructions">
              <input className="zey-input" value={form.entry_instructions} onChange={e => set('entry_instructions', e.target.value)} placeholder="Check in at front desk" />
            </Field>
            <Field label="Dress code">
              <input className="zey-input" value={form.dress_code} onChange={e => set('dress_code', e.target.value)} placeholder="Scrubs, closed-toe shoes" />
            </Field>
          </>
        )}

        {step === 2 && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Phone *">
                <input className="zey-input" type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="(555) 123-4567" />
              </Field>
              <Field label="Email *">
                <input className="zey-input" type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="contact@facility.com" />
              </Field>
            </div>
            <Field label="Website">
              <input className="zey-input" value={form.website} onChange={e => set('website', e.target.value)} placeholder="https://" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Administrator">
                <input className="zey-input" value={form.administrator} onChange={e => set('administrator', e.target.value)} />
              </Field>
              <Field label="Director of Nursing">
                <input className="zey-input" value={form.director_of_nursing} onChange={e => set('director_of_nursing', e.target.value)} />
              </Field>
            </div>
            <Field label="Staffing contact">
              <input className="zey-input" value={form.staffing_contact} onChange={e => set('staffing_contact', e.target.value)} placeholder="Name / phone for shift staffing" />
            </Field>
          </>
        )}

        {step === 3 && (
          <>
            <p className="text-sm text-gray-600 -mt-1">Upload your business documents for verification. Required documents must be provided before you can submit for approval.</p>
            {REQUIRED_DOCS.map(d => {
              const value = docs[d.category];
              const isUploading = uploading === d.category;
              return (
                <div key={d.category} className="rounded-xl border border-gray-200 p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[#172033]">{d.label} {d.required && <span className="text-red-500">*</span>}</p>
                      <p className="text-xs text-gray-500">{d.hint}</p>
                    </div>
                    {value && (
                      <button onClick={() => setDocs(prev => ({ ...prev, [d.category]: null }))} className="text-gray-400 hover:text-red-500" aria-label="Remove">
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  {value ? (
                    <a href={value.file_url} target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-700 hover:bg-gray-100">
                      <FileText className="w-4 h-4 text-[#0288D1]" />
                      <span className="truncate flex-1">{value.name}</span>
                      <span className="text-[#0288D1] font-semibold">View</span>
                    </a>
                  ) : (
                    <label className={`mt-2 flex items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 px-3 py-3 text-sm cursor-pointer hover:border-[#0288D1] ${isUploading ? 'opacity-60 pointer-events-none' : ''}`}>
                      {isUploading ? <><Loader2 className="w-4 h-4 animate-spin text-[#0288D1]" /> Uploading…</> : <><UploadCloud className="w-4 h-4 text-[#0288D1]" /> Choose file</>}
                      <input type="file" className="hidden" onChange={e => handleFile(d.category, e.target.files?.[0])} accept="image/*,application/pdf" />
                    </label>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>

      <div className="px-6 pb-8 flex gap-3">
        {step > 0 && (
          <button onClick={() => setStep(s => s - 1)} className="h-12 px-5 rounded-xl border border-gray-200 flex items-center justify-center text-gray-600">
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
        {step < 3 ? (
          <button
            onClick={() => setStep(s => s + 1)}
            disabled={step === 0 ? !canNext0 : step === 1 ? !canNext1 : !canNext2}
            className="flex-1 h-12 rounded-xl font-bold text-white flex items-center justify-center gap-2 disabled:opacity-40"
            style={{ backgroundColor: ORANGE }}
          >
            Continue <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={finish}
            disabled={!canNext3 || saving}
            className="flex-1 h-12 rounded-xl font-bold text-white flex items-center justify-center gap-2 disabled:opacity-40"
            style={{ backgroundColor: ORANGE }}
          >
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting…</> : facility?.status === 'active' ? <><Check className="w-4 h-4" /> Update Profile</> : <><Check className="w-4 h-4" /> Submit for Approval</>}
          </button>
        )}
      </div>

      <style>{`
        .zey-input { width: 100%; padding: 0.625rem 0.75rem; border-radius: 0.75rem; border: 1px solid #E6E8EF; background: white; font-size: 0.875rem; color: #172033; }
        .zey-input:focus { outline: none; box-shadow: 0 0 0 2px rgba(2, 136, 209,0.15); border-color: #0288D1; }
      `}</style>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1.5">{label}</label>
      {children}
    </div>
  );
}