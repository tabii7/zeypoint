import React, { useEffect, useState } from 'react';
import { api } from '@/api/apiClient';
import { useToast } from '@/components/ui/use-toast';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import { Save, Settings, ShieldCheck, Bell, DollarSign, Clock, Power } from 'lucide-react';

export default function AdminSettings() {
  const { toast } = useToast();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.entities.SystemSetting.list('-created_date', 1)
      .then(records => {
        if (records && records.length) {
          setSettings(records[0]);
        } else {
          // bootstrap default config record
          return api.entities.SystemSetting.create({ platform_name: 'ZEYPOINT' })
            .then(rec => setSettings(rec));
        }
      })
      .catch(() => setSettings(null))
      .finally(() => setLoading(false));
  }, []);

  function update(field, value) {
    setSettings(prev => ({ ...prev, [field]: value }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      const updated = await api.entities.SystemSetting.update(settings.id, {
        platform_name: settings.platform_name,
        support_email: settings.support_email,
        support_phone: settings.support_phone,
        default_service_radius_miles: Number(settings.default_service_radius_miles),
        platform_fee_percent: Number(settings.platform_fee_percent),
        min_hourly_rate: Number(settings.min_hourly_rate),
        max_openings_per_shift: Number(settings.max_openings_per_shift),
        auto_verify_documents: settings.auto_verify_documents,
        require_document_scan: settings.require_document_scan,
        default_timezone: settings.default_timezone,
        maintenance_mode: settings.maintenance_mode,
        new_shift_notifications: settings.new_shift_notifications,
      });
      setSettings(updated);
      toast({ title: 'Settings saved', description: 'Platform configuration updated successfully.' });
    } catch (e) {
      toast({ title: 'Save failed', description: 'Could not update settings.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div>
        <AdminPageHeader title="System Settings" subtitle="Platform-wide configuration" />
        <div className="p-6 space-y-4">
          {[1, 2, 3].map(i => <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div>
        <AdminPageHeader title="System Settings" subtitle="Platform-wide configuration" />
        <div className="p-6">
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <p className="text-sm text-gray-500">Unable to load platform settings.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader title="System Settings" subtitle="Platform-wide configuration">
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-semibold disabled:opacity-60"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </AdminPageHeader>

      <div className="p-6 max-w-3xl space-y-6">
        <Section icon={<Settings className="w-4 h-4" />} title="General">
          <Field label="Platform Name">
            <input value={settings.platform_name || ''} onChange={e => update('platform_name', e.target.value)} className="input" />
          </Field>
          <Field label="Default Timezone">
            <select value={settings.default_timezone || ''} onChange={e => update('default_timezone', e.target.value)} className="input">
              {['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Anchorage', 'Pacific/Honolulu'].map(tz => <option key={tz} value={tz}>{tz}</option>)}
            </select>
          </Field>
        </Section>

        <Section icon={<ShieldCheck className="w-4 h-4" />} title="Compliance & Verification">
          <Toggle label="Auto-verify genuine documents" desc="Automatically mark AI-scanned genuine credentials as verified." checked={settings.auto_verify_documents} onChange={v => update('auto_verify_documents', v)} />
          <Toggle label="Require AI document scan" desc="Run authenticity scan on every uploaded credential." checked={settings.require_document_scan} onChange={v => update('require_document_scan', v)} />
        </Section>

        <Section icon={<DollarSign className="w-4 h-4" />} title="Pricing & Limits">
          <Field label="Platform Fee (%)">
            <input type="number" value={settings.platform_fee_percent ?? 0} onChange={e => update('platform_fee_percent', e.target.value)} className="input" />
          </Field>
          <Field label="Minimum Hourly Rate ($)">
            <input type="number" value={settings.min_hourly_rate ?? 0} onChange={e => update('min_hourly_rate', e.target.value)} className="input" />
          </Field>
          <Field label="Max Openings Per Shift">
            <input type="number" value={settings.max_openings_per_shift ?? 0} onChange={e => update('max_openings_per_shift', e.target.value)} className="input" />
          </Field>
        </Section>

        <Section icon={<Clock className="w-4 h-4" />} title="Shift Matching">
          <Field label="Default Service Radius (miles)">
            <input type="number" value={settings.default_service_radius_miles ?? 0} onChange={e => update('default_service_radius_miles', e.target.value)} className="input" />
          </Field>
        </Section>

        <Section icon={<Bell className="w-4 h-4" />} title="Notifications">
          <Toggle label="New shift notifications" desc="Send push alerts to caregivers when new shifts are posted." checked={settings.new_shift_notifications} onChange={v => update('new_shift_notifications', v)} />
          <Field label="Support Email">
            <input value={settings.support_email || ''} onChange={e => update('support_email', e.target.value)} placeholder="support@zeypoint.com" className="input" />
          </Field>
          <Field label="Support Phone">
            <input value={settings.support_phone || ''} onChange={e => update('support_phone', e.target.value)} className="input" />
          </Field>
        </Section>

        <Section icon={<Power className="w-4 h-4" />} title="System Status">
          <Toggle label="Maintenance mode" desc="Temporarily restrict caregiver access while updates are deployed." checked={settings.maintenance_mode} onChange={v => update('maintenance_mode', v)} />
        </Section>
      </div>

      <style>{`
        .input { width: 100%; padding: 0.5rem 0.75rem; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 0.5rem; font-size: 0.875rem; }
        .input:focus { outline: none; border-color: #2E1A47; }
      `}</style>
    </div>
  );
}

function Section({ icon, title, children }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center text-[#2E1A47]">{icon}</div>
        <h2 className="text-sm font-bold text-gray-900">{title}</h2>
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-700 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function Toggle({ label, desc, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-semibold text-gray-900">{label}</p>
        {desc && <p className="text-xs text-gray-500 mt-0.5">{desc}</p>}
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${checked ? 'bg-[#2E1A47]' : 'bg-gray-300'}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  );
}