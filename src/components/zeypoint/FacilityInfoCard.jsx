import React, { useState } from 'react';
import { api } from '@/api/apiClient';
import { Lock, X, Check, Edit3, Loader2, Building2, ShieldCheck } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export default function FacilityInfoCard({ facility, onUpdate }) {
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    address: facility?.address || '',
    city: facility?.city || '',
    state: facility?.state || '',
    zip: facility?.zip || '',
    phone: facility?.phone || '',
    email: facility?.email || '',
    license_number: facility?.license_number || '',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function verifyPassword() {
    if (!password) { setError('Please enter your password.'); return; }
    setVerifying(true);
    setError('');
    try {
      const me = await api.auth.me();
      // Re-authenticate to confirm identity before allowing sensitive edits
      await api.auth.loginViaEmailPassword(me.email, password);
      // If the platform did not redirect, unlock editing
      setAuthed(true);
      setShowPassword(false);
      setEditing(true);
      setPassword('');
    } catch (e) {
      setError('Incorrect password. Please try again.');
    } finally {
      setVerifying(false);
    }
  }

  async function save() {
    setSaving(true);
    try {
      const updated = await api.entities.Facility.update(facility.id, form);
      onUpdate?.(updated);
      toast({ title: 'Facility information updated' });
      setEditing(false);
      setAuthed(false);
    } catch (e) {
      toast({ title: 'Update failed', description: e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  }

  function cancelEdit() {
    setForm({
      address: facility?.address || '',
      city: facility?.city || '',
      state: facility?.state || '',
      zip: facility?.zip || '',
      phone: facility?.phone || '',
      email: facility?.email || '',
      license_number: facility?.license_number || '',
    });
    setEditing(false);
    setAuthed(false);
  }

  const fullAddress = [facility?.address, facility?.city, facility?.state, facility?.zip].filter(Boolean).join(', ');

  return (
    <div className="bg-white rounded-2xl border border-[#E6E8EF] p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-[#172033]">Facility Information</h2>
        {!editing && (
          <button onClick={() => setShowPassword(true)} className="text-sm font-semibold text-[#4f46e5] flex items-center gap-1 hover:text-[#4338ca]">
            <Edit3 className="w-3.5 h-3.5" /> Edit
          </button>
        )}
      </div>

      <div className="flex gap-4">
        {/* Thumbnail */}
        <div className="hidden sm:block shrink-0">
          {facility?.photo_url ? (
            <img src={facility.photo_url} alt={facility?.display_name || 'Facility'} className="w-28 h-28 rounded-xl object-cover" />
          ) : (
            <div className="w-28 h-28 rounded-xl bg-gradient-to-br from-[#2E1A47] to-[#5A2AA8] flex items-center justify-center">
              <Building2 className="w-10 h-10 text-white/80" />
            </div>
          )}
        </div>

        {/* Info / edit form */}
        {!editing ? (
          <div className="flex-1 space-y-2.5 text-sm">
            <InfoRow label="Address" value={fullAddress || '—'} />
            <InfoRow label="Phone" value={facility?.phone || '—'} />
            <InfoRow label="Email" value={facility?.email || '—'} />
            <InfoRow label="License #" value={facility?.license_number || '—'} />
          </div>
        ) : (
          <div className="flex-1 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#159447] mb-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Identity verified — edit and save below
            </div>
            <EditField label="Address" value={form.address} onChange={v => set('address', v)} />
            <div className="grid grid-cols-3 gap-2">
              <EditField label="City" value={form.city} onChange={v => set('city', v)} />
              <EditField label="State" value={form.state} onChange={v => set('state', v)} />
              <EditField label="ZIP" value={form.zip} onChange={v => set('zip', v)} />
            </div>
            <EditField label="Phone" value={form.phone} onChange={v => set('phone', v)} />
            <EditField label="Email" value={form.email} onChange={v => set('email', v)} />
            <EditField label="License #" value={form.license_number} onChange={v => set('license_number', v)} />
            <div className="flex items-center gap-2 pt-1">
              <button onClick={save} disabled={saving} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-semibold disabled:opacity-50">
                {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : <><Check className="w-4 h-4" /> Save Changes</>}
              </button>
              <button onClick={cancelEdit} className="px-4 py-2 rounded-lg bg-white border border-[#E6E8EF] text-[#667085] text-sm font-semibold">Cancel</button>
            </div>
          </div>
        )}
      </div>

      {/* Password confirmation modal */}
      {showPassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#2E1A47]/10 flex items-center justify-center"><Lock className="w-4.5 h-4.5 text-[#2E1A47]" /></div>
                <h3 className="font-bold text-[#172033]">Confirm Password</h3>
              </div>
              <button onClick={() => { setShowPassword(false); setPassword(''); setError(''); }} className="text-[#667085] hover:text-[#172033]"><X className="w-5 h-5" /></button>
            </div>
            <p className="text-xs text-[#667085] mb-3">For security, enter your account password to edit facility contact and license details.</p>
            <input
              type="password"
              value={password}
              autoFocus
              onChange={e => { setPassword(e.target.value); setError(''); }}
              onKeyDown={e => e.key === 'Enter' && verifyPassword()}
              placeholder="Enter your password"
              className="w-full px-3 py-2.5 rounded-lg border border-[#E6E8EF] text-sm focus:outline-none focus:ring-2 focus:ring-[#2E1A47]/20"
            />
            {error && <p className="text-xs text-[#D93045] mt-2">{error}</p>}
            <button onClick={verifyPassword} disabled={verifying} className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2E1A47] text-white text-sm font-semibold disabled:opacity-50">
              {verifying ? <><Loader2 className="w-4 h-4 animate-spin" /> Verifying…</> : <><Lock className="w-4 h-4" /> Verify & Continue</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-[#667085] text-xs font-semibold shrink-0">{label}</span>
      <span className="text-[#172033] text-sm text-right">{value}</span>
    </div>
  );
}

function EditField({ label, value, onChange }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#667085] mb-1">{label}</label>
      <input value={value} onChange={e => onChange(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E6E8EF] text-sm focus:outline-none focus:ring-2 focus:ring-[#2E1A47]/20" />
    </div>
  );
}