import React, { useEffect, useState, useCallback } from 'react';
import { api } from '@/api/apiClient';
import { useFacility } from '@/components/zeypoint/FacilityProvider';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Users, Plus, ArrowLeft, UserMinus, Clock, Search, Repeat, Heart, Sparkles } from 'lucide-react';

const ROLES = ['PCA','CNA','CMA','Medication Aide','LPN','LVN','RN','Caregiver','Home Health Aide','Direct Support Professional','Medical Assistant'];

export default function CareContinuityCircles() {
  const { facility, locations, user } = useFacility();
  const [circles, setCircles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [members, setMembers] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', role_name: 'CNA', location_id: '', early_access_hours: 24, description: '' });
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removalReason, setRemovalReason] = useState('');
  const [busy, setBusy] = useState(false);

  const loadCircles = useCallback(async () => {
    if (!facility) return;
    setLoading(true);
    try {
      const list = await api.entities.ContinuityCircle.filter({ organization_id: facility.id });
      setCircles(list || []);
    } catch { setCircles([]); }
    finally { setLoading(false); }
  }, [facility]);

  const loadMembers = useCallback(async () => {
    if (!selected) return;
    try {
      const m = await api.entities.ContinuityCircleMember.filter({ circle_id: selected.id });
      setMembers(m || []);
    } catch { setMembers([]); }
  }, [selected]);

  const loadFavorites = useCallback(async () => {
    if (!facility) return;
    try {
      const f = await api.entities.FavoriteCaregiver.filter({ organization_id: facility.id });
      setFavorites(f || []);
    } catch { setFavorites([]); }
  }, [facility]);

  useEffect(() => { loadCircles(); }, [loadCircles]);
  useEffect(() => { if (selected) loadMembers(); else setMembers([]); }, [selected, loadMembers]);
  useEffect(() => { if (inviteOpen) loadFavorites(); }, [inviteOpen, loadFavorites]);

  const doSearch = async () => {
    if (!searchQ.trim()) { setSearchResults([]); return; }
    try {
      const all = await api.entities.CaregiverProfile.list('-created_date', 50);
      const q = searchQ.toLowerCase();
      const matches = (all || []).filter(p =>
        `${p.first_name || ''} ${p.last_name || ''}`.toLowerCase().includes(q) ||
        (p.preferred_name || '').toLowerCase().includes(q)
      );
      setSearchResults(matches.slice(0, 12));
    } catch { setSearchResults([]); }
  };

  const createCircle = async () => {
    if (!form.name.trim()) return;
    setBusy(true);
    try {
      const loc = (locations || []).find(l => l.id === form.location_id);
      const circle = await api.entities.ContinuityCircle.create({
        name: form.name.trim(),
        description: form.description.trim(),
        organization_id: facility.id,
        organization_name: facility.organization_name || facility.display_name,
        location_id: form.location_id || '',
        location_name: loc ? loc.name || loc.location_name : '',
        role_name: form.role_name,
        early_access_hours: Number(form.early_access_hours) || 24,
        status: 'active',
        created_by_name: user?.full_name || '',
      });
      setShowCreate(false);
      setForm({ name: '', role_name: 'CNA', location_id: '', early_access_hours: 24, description: '' });
      await loadCircles();
      setSelected(circle);
    } finally { setBusy(false); }
  };

  const inviteCaregiver = async (cg) => {
    if (!selected || !cg) return;
    setBusy(true);
    try {
      const exists = members.find(m => m.caregiver_user_id === cg.caregiver_user_id && m.status !== 'removed');
      if (exists) { setBusy(false); return; }
      await api.entities.ContinuityCircleMember.create({
        circle_id: selected.id,
        circle_name: selected.name,
        organization_id: facility.id,
        location_name: selected.location_name || '',
        role_name: selected.role_name,
        caregiver_user_id: cg.caregiver_user_id,
        caregiver_name: cg.caregiver_name,
        caregiver_profession: cg.caregiver_profession || '',
        added_reason: cg.source === 'favorite' ? 'favorite' : 'manual',
        status: 'invited',
        invited_at: new Date().toISOString(),
      });
      await api.entities.ContinuityInvitation.create({
        circle_id: selected.id,
        circle_name: selected.name,
        organization_id: facility.id,
        organization_name: facility.organization_name || facility.display_name,
        location_name: selected.location_name || '',
        role_name: selected.role_name,
        caregiver_user_id: cg.caregiver_user_id,
        caregiver_name: cg.caregiver_name,
        caregiver_profession: cg.caregiver_profession || '',
        invited_by_id: user?.id,
        invited_by_name: user?.full_name || '',
        message: `You are invited to join the ${selected.name} continuity circle for ${facility.organization_name || facility.display_name}.`,
        status: 'pending',
        sent_at: new Date().toISOString(),
        early_access_hours: selected.early_access_hours,
      });
      await loadMembers();
      setInviteOpen(false);
    } finally { setBusy(false); }
  };

  const removeMember = async () => {
    if (!removeTarget || !removalReason.trim()) return;
    setBusy(true);
    try {
      await api.entities.ContinuityCircleMember.update(removeTarget.id, {
        status: 'removed',
        removed_at: new Date().toISOString(),
        removal_reason: removalReason.trim(),
      });
      setRemoveTarget(null);
      setRemovalReason('');
      await loadMembers();
    } finally { setBusy(false); }
  };

  const updateEarlyAccess = async (hours) => {
    if (!selected) return;
    try {
      await api.entities.ContinuityCircle.update(selected.id, { early_access_hours: Number(hours) || 24 });
      setSelected({ ...selected, early_access_hours: Number(hours) || 24 });
    } catch {}
  };

  const activeMembers = members.filter(m => m.status === 'active' || m.status === 'invited');
  const activeCount = members.filter(m => m.status === 'active').length;

  if (loading) {
    return <div className="p-6 flex items-center justify-center text-[#667085]"><div className="w-7 h-7 border-4 border-[#E6E8EF] border-t-[#2E1A47] rounded-full animate-spin mr-3" /> Loading continuity circles…</div>;
  }

  if (selected) {
    return (
      <div className="p-4 sm:p-6 max-w-5xl">
        <button onClick={() => setSelected(null)} className="inline-flex items-center gap-1.5 text-sm text-[#667085] hover:text-[#2E1A47] mb-3">
          <ArrowLeft className="w-4 h-4" /> All circles
        </button>
        <AdminPageHeader
          title={selected.name}
          subtitle={`${selected.location_name || 'All locations'} · ${selected.role_name}`}
        />
        {selected.description && <p className="mt-2 text-sm text-[#667085] max-w-2xl">{selected.description}</p>}

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <MetricCard icon={Users} label="Active members" value={activeCount} />
          <MetricCard icon={Clock} label="Early access" value={`${selected.early_access_hours}h`} />
          <MetricCard icon={Repeat} label="Invited" value={members.filter(m => m.status === 'invited').length} />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button onClick={() => setInviteOpen(true)} className="bg-[#0288D1] hover:bg-[#0277BD]">
            <Plus className="w-4 h-4" /> Invite caregiver
          </Button>
          <Label className="text-xs text-[#667085] flex items-center gap-2">
            Early-access window (hours)
            <Input type="number" min={1} defaultValue={selected.early_access_hours}
              onBlur={(e) => updateEarlyAccess(e.target.value)}
              className="w-20 h-8" />
          </Label>
        </div>

        <div className="mt-5 bg-white rounded-2xl border border-[#E6E8EF] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E6E8EF] text-sm font-semibold text-[#172033]">Circle members</div>
          {activeMembers.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#667085]">No members yet. Invite caregivers to build your continuity team.</div>
          ) : (
            <div className="divide-y divide-[#E6E8EF]">
              {activeMembers.map(m => (
                <div key={m.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#2E1A47]/10 flex items-center justify-center text-xs font-bold text-[#2E1A47] shrink-0">
                      {(m.caregiver_name || '?').slice(0,1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-[#172033] truncate">{m.caregiver_name}</p>
                      <p className="text-xs text-[#667085]">{m.caregiver_profession || 'Caregiver'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {m.status === 'active' && <Badge className="bg-[#0288D1]/10 text-[#0288D1] border-0">Active</Badge>}
                    {m.status === 'invited' && <Badge className="bg-amber-100 text-amber-700 border-0">Invited</Badge>}
                    {m.appeal_status === 'requested' && <Badge className="bg-purple-100 text-purple-700 border-0">Appeal open</Badge>}
                    <Button variant="ghost" size="sm" onClick={() => setRemoveTarget(m)} className="text-[#D93045] hover:text-[#B0243A]">
                      <UserMinus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Invite caregiver to {selected.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-[#667085] mb-1.5 block">Search caregivers</Label>
                <div className="flex gap-2">
                  <Input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Name or preferred name" onKeyDown={e => e.key === 'Enter' && doSearch()} />
                  <Button variant="outline" onClick={doSearch}><Search className="w-4 h-4" /></Button>
                </div>
                {searchResults.length > 0 && (
                  <div className="mt-2 space-y-1.5 max-h-40 overflow-y-auto">
                    {searchResults.map(p => (
                      <button key={p.id} onClick={() => inviteCaregiver({ caregiver_user_id: p.user_id || p.id, caregiver_name: `${p.first_name} ${p.last_name}`, caregiver_profession: p.profession, source: 'search' })}
                        className="w-full text-left px-3 py-2 rounded-lg border border-[#E6E8EF] hover:bg-[#F2F8FD] text-sm">
                        {p.first_name} {p.last_name} · <span className="text-[#667085]">{p.profession}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {favorites.length > 0 && (
                <div>
                  <Label className="text-xs text-[#667085] mb-1.5 block flex items-center gap-1"><Heart className="w-3.5 h-3.5" /> Your favorite caregivers</Label>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {favorites.map(f => (
                      <button key={f.id} onClick={() => inviteCaregiver({ caregiver_user_id: f.caregiver_user_id, caregiver_name: f.caregiver_name, caregiver_profession: f.caregiver_profession, source: 'favorite' })}
                        className="w-full text-left px-3 py-2 rounded-lg border border-[#E6E8EF] hover:bg-[#F2F8FD] text-sm">
                        {f.caregiver_name} · <span className="text-[#667085]">{f.caregiver_profession || 'Caregiver'}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {searchResults.length === 0 && favorites.length === 0 && (
                <p className="text-sm text-[#667085]">Search for a caregiver or add favorites first. Declining an invitation never affects a worker's marketplace opportunities.</p>
              )}
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={!!removeTarget} onOpenChange={(o) => !o && (setRemoveTarget(null), setRemovalReason(''))}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Remove {removeTarget?.caregiver_name}?</DialogTitle></DialogHeader>
            <p className="text-sm text-[#667085]">A documented reason is required. The caregiver can appeal the removal.</p>
            <Textarea value={removalReason} onChange={e => setRemovalReason(e.target.value)} placeholder="Reason for removal (e.g., no longer covering this unit)" rows={3} />
            <DialogFooter>
              <Button variant="outline" onClick={() => (setRemoveTarget(null), setRemovalReason(''))}>Cancel</Button>
              <Button onClick={removeMember} disabled={busy || !removalReason.trim()} className="bg-[#D93045] hover:bg-[#B0243A]">Remove with reason</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-5xl">
      <AdminPageHeader title="Care Continuity Circles" subtitle="Preferred teams of caregivers who already know your facility, unit, and routines." />
      <div className="mt-4 flex items-start gap-3 bg-[#F2F8FD] border border-[#E6E8EF] rounded-2xl p-4">
        <Sparkles className="w-5 h-5 text-[#0288D1] shrink-0 mt-0.5" />
        <p className="text-sm text-[#667085]">Circle members receive early access to posted shifts before marketplace release. Declining a circle invitation never affects a worker's normal marketplace opportunities. No resident or client PHI is stored.</p>
      </div>
      <div className="mt-5 flex justify-end">
        <Button onClick={() => setShowCreate(true)} className="bg-[#0288D1] hover:bg-[#0277BD]"><Plus className="w-4 h-4" /> New circle</Button>
      </div>

      {circles.length === 0 ? (
        <div className="mt-6 bg-white rounded-2xl border border-[#E6E8EF] p-12 text-center">
          <div className="w-14 h-14 rounded-full bg-[#0288D1]/10 flex items-center justify-center mx-auto mb-4"><Users className="w-7 h-7 text-[#0288D1]" /></div>
          <p className="font-semibold text-[#172033]">No continuity circles yet</p>
          <p className="text-sm text-[#667085] mt-1">Create a circle by location, unit, or role to build your preferred team.</p>
        </div>
      ) : (
        <div className="mt-5 grid sm:grid-cols-2 gap-4">
          {circles.map(c => {
            const cnt = members && selected?.id === c.id ? members.filter(m => m.status === 'active').length : c.active_member_count || 0;
            return (
              <button key={c.id} onClick={() => setSelected(c)} className="text-left bg-white rounded-2xl border border-[#E6E8EF] p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#172033]">{c.name}</p>
                    <p className="text-xs text-[#667085] mt-0.5">{c.location_name || 'All locations'} · {c.role_name}</p>
                  </div>
                  {c.status === 'archived' && <Badge className="bg-gray-100 text-gray-600 border-0">Archived</Badge>}
                </div>
                <div className="mt-4 flex items-center gap-4 text-xs text-[#667085]">
                  <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {cnt} active</span>
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {c.early_access_hours}h early</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>New continuity circle</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs text-[#667085] mb-1.5 block">Circle name</Label>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g., Memory Care Night Team" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-[#667085] mb-1.5 block">Role</Label>
                <select value={form.role_name} onChange={e => setForm({ ...form, role_name: e.target.value })}
                  className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm">
                  {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <Label className="text-xs text-[#667085] mb-1.5 block">Early access (hours)</Label>
                <Input type="number" min={1} value={form.early_access_hours} onChange={e => setForm({ ...form, early_access_hours: e.target.value })} />
              </div>
            </div>
            <div>
              <Label className="text-xs text-[#667085] mb-1.5 block">Location (optional)</Label>
              <select value={form.location_id} onChange={e => setForm({ ...form, location_id: e.target.value })}
                className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm">
                <option value="">All locations</option>
                {(locations || []).map(l => <option key={l.id} value={l.id}>{l.name || l.location_name}</option>)}
              </select>
            </div>
            <div>
              <Label className="text-xs text-[#667085] mb-1.5 block">Description (optional)</Label>
              <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={createCircle} disabled={busy || !form.name.trim()} className="bg-[#0288D1] hover:bg-[#0277BD]">Create circle</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value }) {
  return (
    <div className="bg-white rounded-2xl border border-[#E6E8EF] p-4">
      <div className="flex items-center gap-2 text-xs text-[#667085]"><Icon className="w-3.5 h-3.5" /> {label}</div>
      <p className="mt-1.5 text-2xl font-bold text-[#172033]">{value}</p>
    </div>
  );
}