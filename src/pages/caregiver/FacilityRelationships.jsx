import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import MobileHeader from '@/components/zeypoint/MobileHeader';
import { Users, Clock, Check, X, Repeat, ArrowRight } from 'lucide-react';

export default function FacilityRelationships() {
  const [me, setMe] = useState(null);
  const [invitations, setInvitations] = useState([]);
  const [active, setActive] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const load = useCallback(async () => {
    try {
      const user = await api.auth.me();
      setMe(user);
      const [invs, mems] = await Promise.all([
        api.entities.ContinuityInvitation.filter({ caregiver_user_id: user.id }).catch(() => []),
        api.entities.ContinuityCircleMember.filter({ caregiver_user_id: user.id }).catch(() => []),
      ]);
      setInvitations((invs || []).filter(i => i.status === 'pending'));
      setActive((mems || []).filter(m => m.status === 'active'));
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const respond = async (inv, accept) => {
    setBusy(true);
    try {
      await api.entities.ContinuityInvitation.update(inv.id, {
        status: accept ? 'accepted' : 'declined',
        responded_at: new Date().toISOString(),
      });
      const members = await api.entities.ContinuityCircleMember.filter({ circle_id: inv.circle_id, caregiver_user_id: inv.caregiver_user_id });
      const m = members && members[0];
      if (m) {
        await api.entities.ContinuityCircleMember.update(m.id, {
          status: accept ? 'active' : 'declined',
          accepted_at: accept ? new Date().toISOString() : '',
        });
      }
      toast({ title: accept ? 'Joined circle' : 'Invitation declined', description: accept ? `You are now part of ${inv.circle_name}.` : undefined });
      await load();
    } finally { setBusy(false); }
  };

  if (loading) {
    return <div className="p-6 flex items-center justify-center text-[#667085]"><div className="w-7 h-7 border-4 border-[#E6E8EF] border-t-[#0288D1] rounded-full animate-spin mr-3" /> Loading…</div>;
  }

  return (
    <div className="min-h-screen bg-[#F5F5F5]">
      <MobileHeader title="Facility Relationships" subtitle="Continuity circle invitations and active teams" />
      <div className="p-4 space-y-6">
        {/* Invitations */}
        <section>
          <h2 className="text-sm font-bold text-[#172033] mb-3 flex items-center gap-1.5"><Users className="w-4 h-4 text-[#0288D1]" /> Continuity invitations</h2>
          {invitations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E6E8EF] p-8 text-center">
              <p className="text-sm text-[#667085]">No pending invitations. Facilities may invite you to join preferred teams that know their unit and routines.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {invitations.map(inv => (
                <div key={inv.id} className="bg-white rounded-2xl border border-[#E6E8EF] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#172033]">{inv.circle_name}</p>
                      <p className="text-xs text-[#667085] mt-0.5">{inv.organization_name}{inv.location_name ? ` · ${inv.location_name}` : ''} · {inv.role_name}</p>
                    </div>
                    <Badge className="bg-amber-100 text-amber-700 border-0">Pending</Badge>
                  </div>
                  {inv.message && <p className="mt-2 text-sm text-[#667085]">{inv.message}</p>}
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-[#667085]"><Clock className="w-3.5 h-3.5" /> {inv.early_access_hours}h early access to posted shifts</div>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" onClick={() => respond(inv, true)} disabled={busy} className="bg-[#0288D1] hover:bg-[#0277BD]"><Check className="w-4 h-4" /> Accept</Button>
                    <Button size="sm" variant="outline" onClick={() => respond(inv, false)} disabled={busy}><X className="w-4 h-4" /> Decline</Button>
                  </div>
                  <p className="mt-2 text-[11px] text-[#667085]">Declining never affects your normal marketplace opportunities.</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Active circles */}
        <section>
          <h2 className="text-sm font-bold text-[#172033] mb-3 flex items-center gap-1.5"><Repeat className="w-4 h-4 text-[#0288D1]" /> Active circles</h2>
          {active.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E6E8EF] p-8 text-center">
              <p className="text-sm text-[#667085]">You are not in any active continuity circles yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {active.map(m => (
                <div key={m.id} className="bg-white rounded-2xl border border-[#E6E8EF] p-4">
                  <p className="font-semibold text-[#172033]">{m.circle_name}</p>
                  <p className="text-xs text-[#667085] mt-0.5">{m.location_name || 'All locations'} · {m.role_name}</p>
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-[#667085]"><Clock className="w-3.5 h-3.5" /> Early access member · {m.repeat_shifts || 0} repeat shifts</div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="pt-2">
          <Link to="/app" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0288D1]">Back to home <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </div>
    </div>
  );
}