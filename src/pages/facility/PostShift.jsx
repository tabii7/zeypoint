import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, inputClass, StatusBadge } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { CalendarPlus, Loader2, Save, Send, AlertCircle, Check } from 'lucide-react';

const PROFESSIONS = ['PCA', 'CNA', 'CMA', 'Medication Aide', 'LPN', 'LVN', 'RN', 'Caregiver', 'Home Health Aide', 'Direct Support Professional', 'Medical Assistant', 'Hospitality Support Worker'];
const SHIFT_TYPES = ['Day', 'Evening', 'Night', 'Weekend', 'Holiday', 'On-call'];
const CLOCK_METHODS = ['gps', 'pin', 'qr', 'supervisor_override'];
const APP_METHODS = ['manual', 'auto', 'invite_only'];
const SHIFT_KINDS = ['single', 'recurring', 'block', 'urgent'];
const CANCEL_POLICIES = ['flexible', 'moderate', 'strict'];

const calcDuration = (start, end, brk) => {
  const [sh, sm] = start.split(':').map(Number);
  let [eh, em] = end.split(':').map(Number);
  let mins = eh * 60 + em - (sh * 60 + sm);
  if (mins <= 0) mins += 24 * 60;
  return (mins - (brk || 0)) / 60;
};

export default function PostShift() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { facility, locations } = useFacility();
  const [units, setUnits] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    location_id: '', unit_id: '', position: 'CNA', openings: 1, date: '', start_time: '07:00',
    end_time: '15:00', break_minutes: 30, hourly_rate: 28, bill_rate: 38, overtime_rate: 42,
    holiday_rate: 0, urgency_bonus: 0, bonus: 0, shift_kind: 'single', shift_type: 'Day',
    application_method: 'manual', application_deadline: '', cancellation_policy: 'moderate',
    clock_in_method: 'gps', auto_match: false, requires_facility_approval: true, supervisor_name: '',
    supervisor_phone: '', responsibilities: '', dress_code: '', parking_info: '', entry_instructions: '',
    requirements: [],
  });

  useEffect(() => {
    if (facility) {
      setForm((f) => ({
        ...f,
        dress_code: facility.dress_code || '',
        parking_info: facility.parking_info || '',
        entry_instructions: facility.entry_instructions || '',
        supervisor_name: facility.administrator || '',
      }));
    }
  }, [facility]);

  useEffect(() => {
    if (form.location_id) {
      api.entities.FacilityUnit.filter({ location_id: form.location_id })
        .then(setUnits).catch(() => setUnits([]));
    } else setUnits([]);
  }, [form.location_id]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleReq = (r) => setForm((f) => ({ ...f, requirements: f.requirements.includes(r) ? f.requirements.filter((x) => x !== r) : [...f.requirements, r] }));

  const duration = calcDuration(form.start_time, form.end_time, form.break_minutes);
  const caregiverEarnings = duration * Number(form.hourly_rate) + Number(form.bonus || 0) + Number(form.urgency_bonus || 0);
  const platformFee = caregiverEarnings * 0.12;
  const facilityTotal = caregiverEarnings + platformFee;

  const canPublish = facility && facility.status === 'active';
  const publishBlocked = facility && facility.status !== 'active';

  const submit = async (asDraft) => {
    if (!facility) {
      toast({ title: 'Complete your facility profile first', variant: 'destructive' });
      return;
    }
    if (!asDraft && !form.date) {
      toast({ title: 'Date is required to publish', variant: 'destructive' });
      return;
    }
    if (asDraft && !form.date && !form.position) {
      toast({ title: 'Add at least a date or position to save a draft', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        facility_id: facility.id,
        facility_name: facility.display_name || facility.organization_name,
        facility_type: facility.facility_type,
        organization_id: facility.id,
        location_id: form.location_id || undefined,
        unit_id: form.unit_id || undefined,
        position: form.position,
        department: units.find((u) => u.id === form.unit_id)?.name || '',
        address: facility.address, city: facility.city, state: facility.state, zip: facility.zip,
        date: form.date, start_time: form.start_time, end_time: form.end_time,
        break_minutes: Number(form.break_minutes), duration_hours: duration,
        hourly_rate: Number(form.hourly_rate), bill_rate: Number(form.bill_rate),
        overtime_rate: Number(form.overtime_rate), holiday_rate: Number(form.holiday_rate),
        urgency_bonus: Number(form.urgency_bonus), bonus: Number(form.bonus) || 0,
        shift_kind: form.shift_kind, shift_type: form.shift_type,
        application_deadline: form.application_deadline || undefined,
        application_method: form.application_method, auto_match: form.auto_match,
        requires_facility_approval: form.requires_facility_approval,
        supervisor_name: form.supervisor_name, supervisor_phone: form.supervisor_phone,
        clock_in_method: form.clock_in_method, cancellation_policy: form.cancellation_policy,
        worker_estimated_pay: caregiverEarnings, platform_fee: platformFee,
        facility_estimated_total: facilityTotal,
        openings: Number(form.openings), filled: 0,
        requirements: form.requirements, responsibilities: form.responsibilities,
        dress_code: form.dress_code, parking_info: form.parking_info, entry_instructions: form.entry_instructions,
        status: asDraft ? 'draft' : 'published',
        published_at: asDraft ? undefined : new Date().toISOString(),
        fictional: false,
      };
      await api.entities.Shift.create(payload);
      toast({ title: asDraft ? 'Draft saved' : 'Shift published', description: asDraft ? 'You can publish it later from Open Shifts.' : 'Caregivers can now apply.' });
      navigate('/facility/shifts');
    } catch (e) {
      toast({ title: 'Could not save shift', description: e.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  if (!facility) return <Page><LoadingState /></Page>;

  return (
    <Page max="max-w-3xl">
      <PageHeader title="Post a Shift" subtitle="Create a shift opening. Save as draft or publish to eligible caregivers." />

      {publishBlocked && (
        <div className="mb-5 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-[#B45309] flex items-start gap-2">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Publishing is blocked</p>
            <p className="text-amber-700">Your facility must be approved before shifts go live. You can still save a draft. Current status: <b>{facility.status}</b>.</p>
          </div>
        </div>
      )}

      <div className="space-y-5">
        <Card title="Where & What">
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Location</label>
              <select value={form.location_id} onChange={(e) => set('location_id', e.target.value)} className={inputClass}>
                <option value="">Main facility</option>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Unit / Department</label>
              <select value={form.unit_id} onChange={(e) => set('unit_id', e.target.value)} className={inputClass} disabled={!form.location_id}>
                <option value="">No specific unit</option>
                {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Role needed</label>
              <select value={form.position} onChange={(e) => set('position', e.target.value)} className={inputClass}>
                {PROFESSIONS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Openings</label>
              <input type="number" min="1" value={form.openings} onChange={(e) => set('openings', e.target.value)} className={inputClass} />
            </div>
          </div>
        </Card>

        <Card title="Schedule">
          <div className="grid sm:grid-cols-3 gap-3">
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Date</label>
              <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} className={inputClass} /></div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Start</label>
              <input type="time" value={form.start_time} onChange={(e) => set('start_time', e.target.value)} className={inputClass} /></div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">End</label>
              <input type="time" value={form.end_time} onChange={(e) => set('end_time', e.target.value)} className={inputClass} /></div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Break (min)</label>
              <input type="number" value={form.break_minutes} onChange={(e) => set('break_minutes', e.target.value)} className={inputClass} /></div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Shift type</label>
              <select value={form.shift_type} onChange={(e) => set('shift_type', e.target.value)} className={inputClass}>
                {SHIFT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select></div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Shift kind</label>
              <select value={form.shift_kind} onChange={(e) => set('shift_kind', e.target.value)} className={inputClass}>
                {SHIFT_KINDS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select></div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Application deadline</label>
              <input type="datetime-local" value={form.application_deadline} onChange={(e) => set('application_deadline', e.target.value)} className={inputClass} /></div>
          </div>
          <p className="mt-3 text-sm text-[#667085]">Duration after break: <b className="text-[#172033]">{duration.toFixed(1)} hrs</b></p>
        </Card>

        <Card title="Compensation">
          <div className="grid sm:grid-cols-3 gap-3">
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Caregiver rate ($/hr)</label>
              <input type="number" value={form.hourly_rate} onChange={(e) => set('hourly_rate', e.target.value)} className={inputClass} /></div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Facility bill rate ($/hr)</label>
              <input type="number" value={form.bill_rate} onChange={(e) => set('bill_rate', e.target.value)} className={inputClass} /></div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Overtime rate ($/hr)</label>
              <input type="number" value={form.overtime_rate} onChange={(e) => set('overtime_rate', e.target.value)} className={inputClass} /></div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Holiday rate ($/hr)</label>
              <input type="number" value={form.holiday_rate} onChange={(e) => set('holiday_rate', e.target.value)} className={inputClass} /></div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Bonus ($)</label>
              <input type="number" value={form.bonus} onChange={(e) => set('bonus', e.target.value)} className={inputClass} /></div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Urgency bonus ($)</label>
              <input type="number" value={form.urgency_bonus} onChange={(e) => set('urgency_bonus', e.target.value)} className={inputClass} /></div>
          </div>
          <div className="mt-4 p-4 rounded-xl bg-[#F7F5FB] grid grid-cols-3 gap-2 text-sm">
            <div><p className="text-xs text-[#667085]">Caregiver earns</p><p className="font-bold text-[#159447]">${caregiverEarnings.toFixed(0)}</p></div>
            <div><p className="text-xs text-[#667085]">Platform fee (12%)</p><p className="font-bold text-[#172033]">${platformFee.toFixed(0)}</p></div>
            <div><p className="text-xs text-[#667085]">Facility total</p><p className="font-bold text-[#2E1A47]">${facilityTotal.toFixed(0)}</p></div>
          </div>
        </Card>

        <Card title="Check-in & Assignment">
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Check-in method</label>
              <select value={form.clock_in_method} onChange={(e) => set('clock_in_method', e.target.value)} className={inputClass}>
                {CLOCK_METHODS.map((m) => <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>)}
              </select></div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Application method</label>
              <select value={form.application_method} onChange={(e) => set('application_method', e.target.value)} className={inputClass}>
                {APP_METHODS.map((m) => <option key={m} value={m}>{m === 'invite_only' ? 'invite only' : m}</option>)}
              </select></div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Supervisor name</label>
              <input value={form.supervisor_name} onChange={(e) => set('supervisor_name', e.target.value)} className={inputClass} /></div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Supervisor phone</label>
              <input value={form.supervisor_phone} onChange={(e) => set('supervisor_phone', e.target.value)} className={inputClass} /></div>
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Cancellation policy</label>
              <select value={form.cancellation_policy} onChange={(e) => set('cancellation_policy', e.target.value)} className={inputClass}>
                {CANCEL_POLICIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select></div>
          </div>
          <div className="mt-3 space-y-2">
            <label className="flex items-center gap-2 text-sm text-[#172033] cursor-pointer">
              <input type="checkbox" checked={form.auto_match} onChange={(e) => set('auto_match', e.target.checked)} className="w-4 h-4 accent-[#2E1A47]" />
              Auto-match eligible caregivers
            </label>
            <label className="flex items-center gap-2 text-sm text-[#172033] cursor-pointer">
              <input type="checkbox" checked={form.requires_facility_approval} onChange={(e) => set('requires_facility_approval', e.target.checked)} className="w-4 h-4 accent-[#2E1A47]" />
              Require my approval before assignment
            </label>
          </div>
        </Card>

        <Card title="Requirements & Instructions">
          <div className="flex flex-wrap gap-2 mb-3">
            {['CNA License', 'RN License', 'LPN License', 'CPR/BLS', 'ACLS', 'Background Check', 'TB Test', '1+ year experience', '2+ years experience'].map((r) => (
              <button key={r} type="button" onClick={() => toggleReq(r)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${form.requirements.includes(r) ? 'bg-[#2E1A47] text-white border-[#2E1A47]' : 'bg-white text-[#667085] border-[#E6E8EF]'}`}>
                {form.requirements.includes(r) && <Check className="w-3 h-3 inline mr-1" />}{r}
              </button>
            ))}
          </div>
          <div className="space-y-3">
            <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Responsibilities</label>
              <textarea rows={3} value={form.responsibilities} onChange={(e) => set('responsibilities', e.target.value)} placeholder="What the caregiver will be doing…" className={inputClass} /></div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Dress code</label>
                <input value={form.dress_code} onChange={(e) => set('dress_code', e.target.value)} className={inputClass} /></div>
              <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Parking</label>
                <input value={form.parking_info} onChange={(e) => set('parking_info', e.target.value)} className={inputClass} /></div>
              <div><label className="block text-xs font-semibold text-[#667085] mb-1.5">Entry instructions</label>
                <input value={form.entry_instructions} onChange={(e) => set('entry_instructions', e.target.value)} className={inputClass} /></div>
            </div>
          </div>
        </Card>

        <div className="flex gap-3 sticky bottom-4">
          <button onClick={() => submit(true)} disabled={submitting} className="px-5 py-3 rounded-xl border border-[#E6E8EF] text-[#667085] font-semibold flex items-center gap-2 disabled:opacity-50">
            <Save className="w-4 h-4" /> Save Draft
          </button>
          <button onClick={() => submit(false)} disabled={submitting || publishBlocked} className="flex-1 px-5 py-3 rounded-xl bg-[#0288D1] hover:bg-[#5BC4F0] text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-50">
            {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : <><Send className="w-4 h-4" /> Publish Shift</>}
          </button>
        </div>
      </div>
    </Page>
  );
}