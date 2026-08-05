import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import MobileHeader from '@/components/zeypoint/MobileHeader';
import { Button } from '@/components/ui/button';
import { Copy, Share2, Mail, MessageSquare, CheckCircle2, Info } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { buildReferralCode, REFERRAL_MILESTONES } from '@/lib/growth';

export default function ReferCaregiver() {
  const { toast } = useToast();
  const [user, setUser] = useState(null);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.auth.me().then(async (u) => {
      setUser(u);
      try { setInvitations(await api.entities.ReferralInvitation.filter({ referrer_user_id: u.id }) || []); } catch {}
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const code = user ? buildReferralCode(user.id) : 'ZP-ZEYPT';
  const link = `${window.location.origin}/login?ref=${code}`;

  async function sendInvite(email) {
    if (!email) return;
    await api.entities.ReferralInvitation.create({
      referrer_user_id: user.id,
      referrer_type: 'caregiver',
      referred_email: email,
      referral_code: code,
      status: 'sent',
      sent_at: new Date().toISOString(),
      is_test: true,
    });
    setInvitations(await api.entities.ReferralInvitation.filter({ referrer_user_id: user.id }) || []);
    toast({ title: 'Invitation recorded' });
  }

  function copy(text) {
    navigator.clipboard?.writeText(text);
    toast({ title: 'Copied' });
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <MobileHeader title="Refer a Caregiver" backTo="/app" />
      <div className="px-4 py-4 space-y-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#2E1A47] to-[#0288D1] p-5 text-white">
          <p className="text-sm opacity-80">Your referral code</p>
          <div className="flex items-center justify-between mt-1">
            <p className="text-2xl font-mono font-bold">{code}</p>
            <button onClick={() => copy(code)} className="p-2 rounded-lg bg-white/15"><Copy className="w-4 h-4" /></button>
          </div>
          <p className="text-xs opacity-80 mt-2">Share your secure link</p>
          <div className="flex items-center gap-2 mt-1">
            <code className="text-[11px] bg-white/15 rounded-lg px-2 py-1 flex-1 truncate">{link}</code>
            <button onClick={() => copy(link)} className="p-2 rounded-lg bg-white/15"><Copy className="w-4 h-4" /></button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <ShareBtn icon={Copy} label="Copy link" onClick={() => copy(link)} />
          <ShareBtn icon={Mail} label="Email" onClick={() => window.location.href = `mailto:?subject=Join%20ZEYPOINT&body=${encodeURIComponent(link)}`} />
          <ShareBtn icon={Share2} label="Share" onClick={() => navigator.share?.({ title: 'ZEYPOINT', text: 'Join me on ZEYPOINT', url: link })} />
        </div>

        <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-[#0B3B53] flex gap-2">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <p>Your reward is paid only after the referred caregiver independently registers, consents, passes onboarding, completes eligible shifts, has approved timesheets, and passes fraud and duplicate-account screening. You see only high-level milestones, never their private onboarding details.</p>
        </div>

        <div>
          <h3 className="text-sm font-bold text-gray-900 mb-2">Referral status</h3>
          {loading ? <p className="text-sm text-gray-400">Loading…</p> : invitations.length === 0 ?
            <p className="text-sm text-gray-400">No invitations yet. Share your code to start.</p> :
            invitations.map(inv => {
              const idx = REFERRAL_MILESTONES.findIndex(m => m.key === inv.status);
              return (
                <div key={inv.id} className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm mb-2">
                  <p className="text-sm font-semibold text-gray-900">{inv.referred_email || 'Invitation'}</p>
                  <div className="flex items-center gap-1 mt-2">
                    {REFERRAL_MILESTONES.map((m, i) => (
                      <React.Fragment key={m.key}>
                        <div className={`w-2 h-2 rounded-full ${i <= idx ? 'bg-[#0288D1]' : 'bg-gray-200'}`} />
                        {i < REFERRAL_MILESTONES.length - 1 && <div className={`flex-1 h-0.5 ${i < idx ? 'bg-[#0288D1]' : 'bg-gray-200'}`} />}
                      </React.Fragment>
                    ))}
                  </div>
                  <div className="flex justify-between mt-1 text-[10px] text-gray-400">
                    {REFERRAL_MILESTONES.map(m => <span key={m.key}>{m.label}</span>)}
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

function ShareBtn({ icon: Icon, label, onClick }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1 py-3 bg-white rounded-xl border border-gray-200 text-xs font-semibold text-gray-700">
      <Icon className="w-4 h-4 text-[#0288D1]" /> {label}
    </button>
  );
}