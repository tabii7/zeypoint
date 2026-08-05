import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import MobileHeader from '@/components/zeypoint/MobileHeader';
import { Button } from '@/components/ui/button';
import { Bell, Mail, MessageSquare, Smartphone, Users, Building2, Clock, Save } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export default function PreferenceCenter() {
  const { toast } = useToast();
  const [user, setUser] = useState(null);
  const [pref, setPref] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.auth.me().then(async (u) => {
      setUser(u);
      try {
        const list = await api.entities.CommunicationPreference.filter({ user_id: u.id });
        if (list && list[0]) setPref(list[0]);
        else setPref({ user_id: u.id, essential_operational: true, shift_alerts: true, marketing_email: false, sms_marketing: false, push_marketing: false, referral_updates: true, facility_sales: true, frequency: 'weekly', quiet_hours_start: '', quiet_hours_end: '' });
      } catch {
        setPref({ user_id: u.id, essential_operational: true, shift_alerts: true, marketing_email: false, sms_marketing: false, push_marketing: false, referral_updates: true, facility_sales: true, frequency: 'weekly', quiet_hours_start: '', quiet_hours_end: '' });
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const toggle = (key) => setPref(p => ({ ...p, [key]: !p[key] }));

  async function save() {
    setSaving(true);
    try {
      if (pref.id) await api.entities.CommunicationPreference.update(pref.id, pref);
      else await api.entities.CommunicationPreference.create(pref);
      toast({ title: 'Preferences saved' });
    } catch { toast({ title: 'Could not save', variant: 'destructive' }); }
    setSaving(false);
  }

  async function unsubscribeMarketing() {
    setSaving(true);
    try {
      await api.entities.UnsubscribeRecord.create({ user_id: user.id, channel: 'all_marketing', unsubscribed_at: new Date().toISOString() });
      setPref(p => ({ ...p, marketing_email: false, sms_marketing: false, push_marketing: false }));
      if (pref.id) await api.entities.CommunicationPreference.update(pref.id, { marketing_email: false, sms_marketing: false, push_marketing: false });
      toast({ title: 'Unsubscribed from marketing' });
    } catch { toast({ title: 'Could not unsubscribe', variant: 'destructive' }); }
    setSaving(false);
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center text-sm text-gray-400">Loading…</div>;

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <MobileHeader title="Communication Preferences" backTo="/app/profile" />
      <div className="px-4 py-4 space-y-4">
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-[#0B3B53]">
          Operational messages (shift assignments, payments, account security) are always sent and are separate from marketing. Optional marketing consent is never pre-checked.
        </div>

        <Section title="Essential (always on)">
          <ToggleRow icon={Bell} label="Shift & operational alerts" desc="Required for shift assignments and payments" on={pref.essential_operational} disabled />
          <ToggleRow icon={Bell} label="Shift alerts" desc="Notifications about your shifts" on={pref.shift_alerts} onToggle={() => toggle('shift_alerts')} />
        </Section>

        <Section title="Marketing">
          <ToggleRow icon={Mail} label="Marketing email" on={pref.marketing_email} onToggle={() => toggle('marketing_email')} />
          <ToggleRow icon={MessageSquare} label="SMS marketing" on={pref.sms_marketing} onToggle={() => toggle('sms_marketing')} />
          <ToggleRow icon={Smartphone} label="Push marketing" on={pref.push_marketing} onToggle={() => toggle('push_marketing')} />
        </Section>

        <Section title="Other">
          <ToggleRow icon={Users} label="Referral updates" desc="Status of people you referred" on={pref.referral_updates} onToggle={() => toggle('referral_updates')} />
          <ToggleRow icon={Building2} label="Facility sales communication" on={pref.facility_sales} onToggle={() => toggle('facility_sales')} />
        </Section>

        <Section title="Frequency & quiet hours">
          <div className="flex items-center gap-2 py-2">
            <span className="text-sm text-gray-700">Frequency</span>
            <select value={pref.frequency} onChange={e => setPref(p => ({ ...p, frequency: e.target.value }))}
              className="text-sm border border-gray-200 rounded-lg px-2 py-1 bg-white">
              <option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
            </select>
          </div>
          <div className="flex items-center gap-2 py-2">
            <Clock className="w-4 h-4 text-gray-400" />
            <input type="time" value={pref.quiet_hours_start || ''} onChange={e => setPref(p => ({ ...p, quiet_hours_start: e.target.value }))} className="text-sm border border-gray-200 rounded-lg px-2 py-1" />
            <span className="text-xs text-gray-400">to</span>
            <input type="time" value={pref.quiet_hours_end || ''} onChange={e => setPref(p => ({ ...p, quiet_hours_end: e.target.value }))} className="text-sm border border-gray-200 rounded-lg px-2 py-1" />
          </div>
        </Section>

        <Button onClick={save} disabled={saving} className="w-full bg-[#0288D1] hover:bg-[#0288D1]/90">
          <Save className="w-4 h-4 mr-2" /> Save preferences
        </Button>
        <Button onClick={unsubscribeMarketing} disabled={saving} variant="outline" className="w-full border-gray-300">
          Unsubscribe from all marketing
        </Button>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
      <h3 className="text-sm font-bold text-gray-900 mb-1">{title}</h3>
      {children}
    </div>
  );
}

function ToggleRow({ icon: Icon, label, desc, on, onToggle, disabled }) {
  return (
    <div className="flex items-center justify-between py-2 border-t border-gray-100 first:border-0">
      <div className="flex items-center gap-3">
        <Icon className="w-4 h-4 text-gray-400" />
        <div>
          <p className="text-sm font-medium text-gray-900">{label}</p>
          {desc && <p className="text-[11px] text-gray-400">{desc}</p>}
        </div>
      </div>
      <button onClick={onToggle} disabled={disabled}
        className={`w-11 h-6 rounded-full relative transition ${on ? 'bg-[#0288D1]' : 'bg-gray-200'} ${disabled ? 'opacity-60' : ''}`}>
        <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition ${on ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </div>
  );
}