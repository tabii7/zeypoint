import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import { useFacility } from '@/components/zeypoint/FacilityProvider';
import { Button } from '@/components/ui/button';
import { Copy, Building2, Info, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { buildReferralCode } from '@/lib/growth';

export default function ReferFacility() {
  const { toast } = useToast();
  const { facility } = useFacility();
  const [user, setUser] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [invitations, setInvitations] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.auth.me().then(u => setUser(u)).catch(() => {});
    api.entities.ReferralInvitation.filter({ referrer_type: 'facility' }).then(setInvitations).catch(() => {});
  }, []);

  const code = user ? buildReferralCode((facility?.id || '') + (user?.id || '')) : 'ZP-FAC';
  const link = `${window.location.origin}/for-facilities?ref=${code}`;

  async function submit(e) {
    e.preventDefault();
    if (!name || !email) return;
    setSaving(true);
    try {
      await api.entities.ReferralInvitation.create({
        referrer_user_id: user?.id || '',
        referrer_type: 'facility',
        referred_email: email,
        referral_code: code,
        status: 'sent',
        sent_at: new Date().toISOString(),
        is_test: true,
      });
      setInvitations(await api.entities.ReferralInvitation.filter({ referrer_type: 'facility' }) || []);
      setName(''); setEmail('');
      toast({ title: 'Facility referral recorded' });
    } catch { toast({ title: 'Could not save', variant: 'destructive' }); }
    setSaving(false);
  }

  function copy(text) { navigator.clipboard?.writeText(text); toast({ title: 'Copied' }); }

  return (
    <div>
      <AdminPageHeader title="Refer a Facility" subtitle="Invite an independent facility to ZEYPOINT" />
      <div className="p-4 space-y-4 max-w-3xl">
        <div className="rounded-2xl bg-gradient-to-br from-[#2E1A47] to-[#0288D1] p-5 text-white">
          <p className="text-sm opacity-80">Your facility referral code</p>
          <div className="flex items-center justify-between mt-1">
            <p className="text-2xl font-mono font-bold">{code}</p>
            <button onClick={() => copy(code)} className="p-2 rounded-lg bg-white/15"><Copy className="w-4 h-4" /></button>
          </div>
          <code className="block text-[11px] bg-white/15 rounded-lg px-2 py-1 mt-2 truncate">{link}</code>
        </div>

        <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-xl p-3 text-xs text-red-800">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <p>Referrals are for independent facilities only. Patient, resident, and healthcare-service-recipient referrals are never rewarded. The referred facility must register, verify its business, sign agreements, and complete eligible paid shifts.</p>
        </div>

        <form onSubmit={submit} className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm space-y-3">
          <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2"><Building2 className="w-4 h-4 text-[#0288D1]" /> Refer a facility</h3>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Facility name" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Decision-maker email" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          <Button type="submit" disabled={saving} className="bg-[#0288D1] hover:bg-[#0288D1]/90">Record referral</Button>
        </form>

        {invitations.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
            <h3 className="font-bold text-gray-900 text-sm mb-2">Your referrals</h3>
            {invitations.map(inv => (
              <div key={inv.id} className="flex items-center justify-between py-2 border-t border-gray-100 first:border-0">
                <span className="text-sm text-gray-700">{inv.referred_email}</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#0288D1] capitalize">{inv.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}