import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, StatusBadge } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { UserCheck, Check, X, Star, MessageSquare, Ban, Loader2 } from 'lucide-react';

export default function Applicants() {
  const { toast } = useToast();
  const { facility } = useFacility();
  const [apps, setApps] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('applied');

  useEffect(() => {
    if (!facility) return;
    (async () => {
      try {
        const [a, s, asg] = await Promise.all([
          api.entities.ShiftApplication.filter({ facility_id: facility.id }, '-applied_at').catch(() => []),
          api.entities.Shift.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.ShiftAssignment.filter({ facility_id: facility.id }).catch(() => []),
        ]);
        setApps((a || []).filter(notFictional));
        setShifts((s || []).filter(notFictional));
        setAssignments(asg || []);
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  const accept = async (app) => {
    const shift = shifts.find((s) => s.id === app.shift_id);
    if (!shift) { toast({ title: 'Shift not found', variant: 'destructive' }); return; }
    // prevent duplicate assignment
    const dup = assignments.find((a) => a.shift_id === app.shift_id && a.caregiver_user_id === app.caregiver_id);
    if (dup) { toast({ title: 'Already assigned', description: 'This caregiver is already assigned.', variant: 'destructive' }); return; }
    try {
      const newFilled = (shift.filled || 0) + 1;
      const newStatus = newFilled >= (shift.openings || 1) ? 'filled' : 'partially_filled';
      await api.entities.ShiftAssignment.create({
        shift_id: app.shift_id, caregiver_user_id: app.caregiver_id, caregiver_name: app.caregiver_name,
        caregiver_profession: app.caregiver_profession, facility_id: facility.id, facility_name: facility.display_name || facility.organization_name,
        organization_id: facility.id, position: app.position, shift_date: app.shift_date,
        hourly_rate: shift.hourly_rate, bonus: shift.bonus || 0, assignment_status: 'assigned',
        assigned_by: facility.id, assigned_at: new Date().toISOString(),
      });
      await api.entities.Shift.update(shift.id, { filled: newFilled, status: newStatus });
      await api.entities.ShiftApplication.update(app.id, { application_status: 'assigned', reviewed_at: new Date().toISOString() });
      setAssignments((p) => [...p, { shift_id: app.shift_id, caregiver_user_id: app.caregiver_id }]);
      setApps((p) => p.map((x) => (x.id === app.id ? { ...x, application_status: 'assigned' } : x)));
      toast({ title: 'Caregiver assigned', description: `${app.caregiver_name} is now assigned to ${app.position}.` });
    } catch (e) {
      toast({ title: 'Assignment failed', description: e.message, variant: 'destructive' });
    }
  };

  const setStatus = async (app, status) => {
    try {
      await api.entities.ShiftApplication.update(app.id, { application_status: status, reviewed_at: new Date().toISOString() });
      setApps((p) => p.map((x) => (x.id === app.id ? { ...x, application_status: status } : x)));
      toast({ title: `Application ${status}` });
    } catch (e) {
      toast({ title: 'Update failed', description: e.message, variant: 'destructive' });
    }
  };

  const favorite = async (app) => {
    try {
      const existing = await api.entities.FavoriteCaregiver.filter({ facility_user_id: facility.id, caregiver_user_id: app.caregiver_id });
      if (existing.length) { toast({ title: 'Already a favorite' }); return; }
      await api.entities.FavoriteCaregiver.create({ organization_id: facility.id, facility_user_id: facility.id, caregiver_user_id: app.caregiver_id, caregiver_name: app.caregiver_name, caregiver_profession: app.caregiver_profession, added_by: facility.id, added_at: new Date().toISOString() });
      toast({ title: 'Added to favorites' });
    } catch (e) {
      toast({ title: 'Could not favorite', description: e.message, variant: 'destructive' });
    }
  };

  const block = async (app) => {
    if (!confirm(`Block ${app.caregiver_name} from future shifts at this facility?`)) return;
    try {
      await api.entities.BlockedRelationship.create({ blocker_type: 'facility', blocker_id: facility.id, blocked_type: 'caregiver', blocked_id: app.caregiver_id, reason: 'Facility request' });
      toast({ title: 'Caregiver blocked', description: 'They will not see your future shifts.' });
    } catch (e) {
      toast({ title: 'Could not block', description: e.message, variant: 'destructive' });
    }
  };

  const counts = {
    applied: apps.filter((a) => a.application_status === 'applied').length,
    shortlisted: apps.filter((a) => a.application_status === 'shortlisted').length,
    assigned: apps.filter((a) => a.application_status === 'assigned').length,
    declined: apps.filter((a) => a.application_status === 'declined').length,
  };
  const filtered = apps.filter((a) => a.application_status === filter);
  const grouped = filtered.reduce((acc, a) => {
    const key = a.shift_id || 'unassigned';
    (acc[key] = acc[key] || []).push(a);
    return acc;
  }, {});

  if (loading) return <Page><LoadingState label="Loading applicants…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Applicants" subtitle="Review eligibility and assign caregivers to your shifts." />

      <div className="flex gap-2 mb-5 overflow-x-auto zey-no-scrollbar pb-1">
        {[{ k: 'applied', l: 'New', c: counts.applied }, { k: 'shortlisted', l: 'Shortlisted', c: counts.shortlisted }, { k: 'assigned', l: 'Assigned', c: counts.assigned }, { k: 'declined', l: 'Declined', c: counts.declined }].map((t) => (
          <button key={t.k} onClick={() => setFilter(t.k)}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap flex items-center gap-2 ${filter === t.k ? 'bg-[#2E1A47] text-white' : 'bg-white text-[#667085] border border-[#E6E8EF]'}`}>
            {t.l}<span className={`text-xs px-1.5 py-0.5 rounded-full ${filter === t.k ? 'bg-white/20' : 'bg-[#F7F5FB]'}`}>{t.c}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={UserCheck} title="No applications here" message="When caregivers apply to your shifts, they appear here for review." />
      ) : (
        <div className="space-y-5">
          {Object.entries(grouped).map(([shiftId, list]) => {
            const shift = shifts.find((s) => s.id === shiftId);
            return (
              <div key={shiftId}>
                {shift && (
                  <div className="mb-2 px-1">
                    <p className="font-bold text-[#172033] text-sm">{shift.position} · {shift.date} {shift.start_time}–{shift.end_time}</p>
                    <p className="text-xs text-[#667085]">{shift.filled || 0}/{shift.openings || 1} filled · ${shift.hourly_rate}/hr</p>
                  </div>
                )}
                <div className="space-y-3">
                  {list.map((app) => (
                    <Card key={app.id}>
                      <div className="flex items-start gap-3 mb-3">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#2E1A47] to-[#5A2AA8] flex items-center justify-center text-white font-semibold shrink-0">
                          {app.caregiver_name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-bold text-[#172033]">{app.caregiver_name}</p>
                            <StatusBadge status={app.application_status} />
                          </div>
                          <p className="text-sm text-[#667085]">{app.caregiver_profession || app.position} · Applied {app.shift_date || '—'}</p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#159447]/10 text-[#159447]">Verified</span>
                            <span className="text-xs text-[#667085]">Trust Passport available</span>
                          </div>
                        </div>
                      </div>
                      {app.application_status === 'applied' && (
                        <div className="flex gap-2 pt-2 border-t border-[#E6E8EF] flex-wrap">
                          <button onClick={() => accept(app)} className="flex-1 min-w-[120px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#159447] text-white text-sm font-semibold"><Check className="w-4 h-4" /> Accept</button>
                          <button onClick={() => setStatus(app, 'shortlisted')} className="px-3 py-2 rounded-lg bg-[#2E1A47]/10 text-[#2E1A47] text-sm font-semibold"><Star className="w-4 h-4" /></button>
                          <button onClick={() => setStatus(app, 'declined')} className="px-3 py-2 rounded-lg bg-red-50 text-[#D93045] text-sm font-semibold"><X className="w-4 h-4" /></button>
                          <button onClick={() => favorite(app)} className="px-3 py-2 rounded-lg bg-white border border-[#E6E8EF] text-[#667085] text-sm font-semibold" title="Add to favorites"><Star className="w-4 h-4" /></button>
                          <button onClick={() => block(app)} className="px-3 py-2 rounded-lg bg-white border border-[#E6E8EF] text-[#667085] text-sm font-semibold" title="Block"><Ban className="w-4 h-4" /></button>
                        </div>
                      )}
                      {app.application_status === 'shortlisted' && (
                        <div className="flex gap-2 pt-2 border-t border-[#E6E8EF]">
                          <button onClick={() => accept(app)} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#159447] text-white text-sm font-semibold"><Check className="w-4 h-4" /> Assign to Shift</button>
                          <button onClick={() => setStatus(app, 'declined')} className="px-3 py-2 rounded-lg bg-red-50 text-[#D93045] text-sm font-semibold"><X className="w-4 h-4" /></button>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Page>
  );
}