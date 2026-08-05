import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, inputClass } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { UserCog, Plus, Loader2, Info } from 'lucide-react';

const ROLES = ['facility_owner', 'facility_admin', 'director_of_nursing', 'staffing_coordinator', 'facility_supervisor', 'billing_manager'];

export default function FacilityTeam() {
  const { toast } = useToast();
  const { facility } = useFacility();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inviting, setInviting] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('staffing_coordinator');

  const load = async () => {
    if (!facility) return;
    try {
      const m = await api.entities.FacilityMembership.filter({ organization_id: facility.id }).catch(() => []);
      setMembers(m || []);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [facility]);

  const invite = async () => {
    if (!email.trim()) { toast({ title: 'Email required', variant: 'destructive' }); return; }
    if (role === 'super_admin') { toast({ title: 'You cannot assign super-admin', variant: 'destructive' }); return; }
    try {
      await api.users.inviteUser(email.trim(), 'user');
      await api.entities.FacilityMembership.create({ user_email: email.trim(), organization_id: facility.id, organization_name: facility.display_name || facility.organization_name, facility_role: role, location_ids: [], active: true, invited_by: facility.id, invited_at: new Date().toISOString() });
      await api.entities.AuditLog.create({ actor_id: facility.id, action: 'team_invite', entity_type: 'FacilityMembership', after: { email, role } });
      setEmail(''); setRole('staffing_coordinator'); setInviting(false);
      toast({ title: 'Invitation sent', description: `${email} was invited as ${role}.` });
      await load();
    } catch (e) {
      toast({ title: 'Could not invite', description: e.message, variant: 'destructive' });
    }
  };

  if (loading) return <Page><LoadingState label="Loading team…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Facility Team & Roles" subtitle="Invite team members with location-level permissions."
        actions={<button onClick={() => setInviting(true)} className="px-3.5 py-2 bg-[#2E1A47] text-white rounded-lg font-semibold text-sm flex items-center gap-1.5"><Plus className="w-4 h-4" /> Invite</button>} />
      <div className="mb-4 p-3 rounded-xl bg-[#F7F5FB] text-xs text-[#667085] flex items-start gap-2">
        <Info className="w-4 h-4 mt-0.5 shrink-0" />
        You cannot assign super-admin roles. Directors of nursing and staffing roles have no finance access unless explicitly permitted.
      </div>
      {inviting && (
        <Card title="Invite Team Member" className="mb-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <input placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            <select value={role} onChange={(e) => setRole(e.target.value)} className={inputClass}>{ROLES.map((r) => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}</select>
          </div>
          <button onClick={invite} className="mt-3 px-4 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-semibold flex items-center gap-2">Send invitation</button>
        </Card>
      )}
      {members.length === 0 ? (
        <EmptyState icon={UserCog} title="No team members yet" message="Invite colleagues to help manage shifts, timesheets and billing." />
      ) : (
        <div className="space-y-2">
          {members.map((m) => (
            <div key={m.id} className="flex items-center justify-between p-3 rounded-xl bg-white border border-[#E6E8EF]">
              <div><p className="font-semibold text-[#172033]">{m.user_name || m.user_email || 'Pending'}</p><p className="text-xs text-[#667085] capitalize">{(m.facility_role || '').replace(/_/g, ' ')}{m.accepted_at ? '' : ' · Invited'}</p></div>
              <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${m.active ? 'bg-[#159447]/10 text-[#159447]' : 'bg-gray-100 text-gray-500'}`}>{m.active ? 'Active' : 'Inactive'}</span>
            </div>
          ))}
        </div>
      )}
    </Page>
  );
}