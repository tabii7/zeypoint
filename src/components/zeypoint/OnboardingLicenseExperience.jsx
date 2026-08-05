import React, { useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Plus, Trash2, Briefcase } from 'lucide-react';
import { US_STATES } from '@/lib/usStates';

const FACILITY_TYPES = [
  'Assisted Living', 'Skilled Nursing', 'Rehabilitation', 'Memory Care',
  'Home Health', 'Hospice', 'Dialysis', 'Hospital', 'Long-Term Acute Care',
  'Independent Living', 'Behavioral Health', 'Personal Care Home',
];

// Onboarding step: state license, years/months of experience, employment
// history, and facility-type experience. Reports readiness upward so the
// Continue button stays locked until the required license fields are filled.
export default function OnboardingLicenseExperience({ value = {}, onChange, onReadyChange }) {
  const v = value || {};
  const set = (k, val) => onChange?.({ [k]: val });

  const yearsFilled = String(v.years_experience ?? '').trim() !== '';
  const ready = !!(v.license_number?.trim() && v.license_state && yearsFilled);

  useEffect(() => { onReadyChange?.(ready); }, [ready, onReadyChange]);

  const jobs = v.employment_history || [];
  const addJob = () => set('employment_history', [...jobs, { employer: '', role: '', facility_type: '', start_date: '', end_date: '' }]);
  const updateJob = (i, k, val) => set('employment_history', jobs.map((j, idx) => (idx === i ? { ...j, [k]: val } : j)));
  const removeJob = (i) => set('employment_history', jobs.filter((_, idx) => idx !== i));

  const fte = v.facility_type_experience || [];
  const toggleFte = (ft) => set('facility_type_experience', fte.includes(ft) ? fte.filter((x) => x !== ft) : [...fte, ft]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="lic_num">License number <span className="text-red-500">*</span></Label>
          <Input id="lic_num" value={v.license_number || ''} onChange={(e) => set('license_number', e.target.value)} className="h-11" placeholder="RN-123456" />
        </div>
        <div className="space-y-1.5">
          <Label>License state <span className="text-red-500">*</span></Label>
          <Select value={v.license_state || ''} onValueChange={(val) => set('license_state', val)}>
            <SelectTrigger className="h-11"><SelectValue placeholder="GA" /></SelectTrigger>
            <SelectContent>
              {US_STATES.map((s) => <SelectItem key={s.code} value={s.code}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="yrs">Years of experience <span className="text-red-500">*</span></Label>
          <Input id="yrs" type="number" min="0" value={v.years_experience ?? ''} onChange={(e) => set('years_experience', e.target.value)} className="h-11" placeholder="5" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mos">Additional months</Label>
          <Input id="mos" type="number" min="0" max="11" value={v.experience_months ?? ''} onChange={(e) => set('experience_months', e.target.value)} className="h-11" placeholder="6" />
        </div>
      </div>

      <div className="pt-2 border-t border-gray-100">
        <Label>Facility types you've worked in</Label>
        <div className="flex flex-wrap gap-2 mt-2">
          {FACILITY_TYPES.map((ft) => {
            const on = fte.includes(ft);
            return (
              <button key={ft} type="button" onClick={() => toggleFte(ft)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${on ? 'bg-[#0288D1] text-white border-[#0288D1]' : 'bg-white text-gray-600 border-gray-200'}`}>
                {ft}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-2 border-t border-gray-100">
        <div className="flex items-center justify-between mb-2">
          <Label className="flex items-center gap-1.5"><Briefcase className="w-3.5 h-3.5" /> Employment history</Label>
          <button type="button" onClick={addJob} className="text-xs font-bold text-[#0288D1] flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Add job</button>
        </div>
        {jobs.length === 0 ? (
          <p className="text-[11px] text-gray-400">Add your recent roles — employer, position, dates, and facility type.</p>
        ) : (
          <div className="space-y-3">
            {jobs.map((j, i) => (
              <div key={i} className="rounded-xl border border-gray-200 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-gray-400">ROLE {i + 1}</span>
                  <button type="button" onClick={() => removeJob(i)} className="text-gray-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input value={j.employer} onChange={(e) => updateJob(i, 'employer', e.target.value)} className="h-10" placeholder="Employer" />
                  <Input value={j.role} onChange={(e) => updateJob(i, 'role', e.target.value)} className="h-10" placeholder="Position" />
                  <Input type="date" value={j.start_date} onChange={(e) => updateJob(i, 'start_date', e.target.value)} className="h-10" placeholder="Start" />
                  <Input type="date" value={j.end_date} onChange={(e) => updateJob(i, 'end_date', e.target.value)} className="h-10" placeholder="End" />
                </div>
                <Input value={j.facility_type} onChange={(e) => updateJob(i, 'facility_type', e.target.value)} className="h-10" placeholder="Facility type (e.g. Skilled Nursing)" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}