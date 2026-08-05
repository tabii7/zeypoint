import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
import { Button } from '@/components/ui/button';
import { Users, Building2, Heart, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

const COUNTIES = ['Fulton', 'DeKalb', 'Gwinnett', 'Cobb', 'Clayton', 'Chatham', 'Richmond', 'Muscogee', 'Bibb', 'Forsyth'];

export default function FoundingCommunity() {
  const { toast } = useToast();
  const [entryType, setEntryType] = useState('caregiver');
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: '', city: '', county: '', organization_name: '', consent: false, referral_source: '' });
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!form.name || !form.email || !form.consent) { toast({ title: 'Name, email and consent are required', variant: 'destructive' }); return; }
    setSaving(true);
    try {
      await api.entities.WaitlistEntry.create({ ...form, entry_type: entryType, status: 'pending', is_test: true });
      setDone(true);
    } catch { toast({ title: 'Could not join waitlist', variant: 'destructive' }); }
    setSaving(false);
  }

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="zey-gradient-hero px-4 py-6 text-white">
        <div className="max-w-3xl mx-auto">
          <ZeypointLogo size={28} />
          <h1 className="text-2xl font-bold mt-4">ZEYPOINT Georgia Founding Community</h1>
          <p className="text-sm opacity-90 mt-1">A controlled pilot for caregivers, facilities, and community partners. No fake scarcity, no fake countdowns — just an honest early group shaping staffing across Georgia.</p>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        <div className="grid md:grid-cols-3 gap-3 mb-6">
          <TypeCard active={entryType === 'caregiver'} onClick={() => setEntryType('caregiver')} icon={Users} title="Caregiver" desc="Join early for flexible shifts" />
          <TypeCard active={entryType === 'facility'} onClick={() => setEntryType('facility')} icon={Building2} title="Facility" desc="Pilot staffing coverage" />
          <TypeCard active={entryType === 'partner'} onClick={() => setEntryType('partner')} icon={Heart} title="Community Partner" desc="Workforce associations & training" />
        </div>

        {done ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center shadow-sm">
            <CheckCircle2 className="w-10 h-10 text-[#159447] mx-auto" />
            <h2 className="font-bold text-lg mt-3">You're on the list</h2>
            <p className="text-sm text-gray-500 mt-1">We'll reach out when the pilot opens in your area. No spam — your consent controls everything.</p>
            <Link to="/" className="inline-block mt-4 text-sm font-semibold text-[#0288D1]">Back to home</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm space-y-3">
            <div className="grid md:grid-cols-2 gap-3">
              <Field label="Full name" value={form.name} onChange={v => set('name', v)} />
              <Field label="Email" value={form.email} onChange={v => set('email', v)} type="email" />
              <Field label="Phone (optional)" value={form.phone} onChange={v => set('phone', v)} />
              {entryType !== 'partner' && <Field label={entryType === 'caregiver' ? 'Role' : 'Facility type'} value={form.role} onChange={v => set('role', v)} />}
              {entryType === 'facility' && <Field label="Organization name" value={form.organization_name} onChange={v => set('organization_name', v)} />}
              <Field label="City" value={form.city} onChange={v => set('city', v)} />
              <div>
                <label className="text-xs font-semibold text-gray-600">County</label>
                <select value={form.county} onChange={e => set('county', e.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white mt-1">
                  <option value="">Select county</option>
                  {COUNTIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <Field label="Referral source (optional)" value={form.referral_source} onChange={v => set('referral_source', v)} />
            </div>
            <label className="flex items-start gap-2 text-xs text-gray-600">
              <input type="checkbox" checked={form.consent} onChange={e => set('consent', e.target.checked)} className="mt-0.5" />
              <span>I consent to receive updates about the ZEYPOINT pilot. I can unsubscribe at any time. Essential operational messages are separate from marketing.</span>
            </label>
            <Button type="submit" disabled={saving} className="w-full bg-[#0288D1] hover:bg-[#0288D1]/90">Join the founding community</Button>
          </form>
        )}

        <p className="text-[11px] text-gray-400 mt-4 text-center">Terms apply. ZEYPOINT does not show fake customer counts, fake testimonials, or fake scarcity.</p>
      </main>
    </div>
  );
}

function TypeCard({ active, onClick, icon: Icon, title, desc }) {
  return (
    <button onClick={onClick} className={`text-left p-4 rounded-2xl border-2 transition ${active ? 'border-[#0288D1] bg-blue-50' : 'border-gray-200 bg-white'}`}>
      <Icon className={`w-6 h-6 ${active ? 'text-[#0288D1]' : 'text-gray-400'}`} />
      <p className="font-bold text-sm mt-2 text-gray-900">{title}</p>
      <p className="text-xs text-gray-500">{desc}</p>
    </button>
  );
}

function Field({ label, value, onChange, type = 'text' }) {
  return (
    <div>
      <label className="text-xs font-semibold text-gray-600">{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mt-1" />
    </div>
  );
}