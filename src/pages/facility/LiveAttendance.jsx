import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, StatusBadge } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { Radio, MapPin, Clock, ShieldAlert } from 'lucide-react';

const EVENT_LABELS = { on_the_way: 'On the way', arrival: 'Arrived', check_in: 'Checked in', break_start: 'Break started', break_end: 'Break ended', check_out: 'Checked out' };

export default function LiveAttendance() {
  const { toast } = useToast();
  const { facility } = useFacility();
  const [events, setEvents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [override, setOverride] = useState(null);
  const [overrideReason, setOverrideReason] = useState('');

  useEffect(() => {
    if (!facility) return;
    (async () => {
      try {
        const asg = await api.entities.ShiftAssignment.filter({ facility_id: facility.id }).catch(() => []);
        const realAsg = (asg || []).filter(notFictional);
        setAssignments(realAsg);
        if (realAsg.length) {
          const ev = await api.entities.AttendanceEvent.filter({}).catch(() => []);
          setEvents((ev || []).filter((e) => realAsg.some((a) => a.id === e.assignment_id)));
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  const supervisorOverride = async (assignment, eventType) => {
    if (!overrideReason.trim()) { toast({ title: 'Reason required', variant: 'destructive' }); return; }
    try {
      const ev = await api.entities.AttendanceEvent.create({ assignment_id: assignment.id, shift_id: assignment.shift_id, caregiver_user_id: assignment.caregiver_user_id, event_type: eventType, event_time: new Date().toISOString(), supervisor_override_by: facility.id, flagged: true, flag_reason: 'Supervisor override: ' + overrideReason });
      await api.entities.AuditLog.create({ actor_id: facility.id, action: 'attendance_override', entity_type: 'AttendanceEvent', entity_id: ev.id, reason: overrideReason, after: { assignment_id: assignment.id, event_type: eventType } });
      setEvents((p) => [...p, ev]);
      setOverride(null); setOverrideReason('');
      toast({ title: 'Override recorded', description: 'Logged with reason and audit entry.' });
    } catch (e) {
      toast({ title: 'Override failed', description: e.message, variant: 'destructive' });
    }
  };

  const activeAssignments = assignments.filter((a) => ['confirmed', 'on_the_way', 'checked_in', 'in_progress', 'checked_out', 'at_risk'].includes(a.assignment_status));

  if (loading) return <Page><LoadingState label="Loading attendance…" /></Page>;

  return (
    <Page max="max-w-5xl">
      <PageHeader title="Live Attendance" subtitle="Real-time check-in, breaks and check-out. Supervisor overrides require a reason." />

      {activeAssignments.length === 0 ? (
        <EmptyState icon={Radio} title="No active attendance" message="When assigned caregivers confirm and check in, their live status appears here." />
      ) : (
        <div className="space-y-3">
          {activeAssignments.map((a) => {
            const evs = events.filter((e) => e.assignment_id === a.id).sort((x, y) => (x.event_time || '').localeCompare(y.event_time || ''));
            const last = evs[evs.length - 1];
            return (
              <Card key={a.id}>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <p className="font-bold text-[#172033]">{a.caregiver_name} <span className="text-sm text-[#667085] font-normal">· {a.position}</span></p>
                    <p className="text-xs text-[#667085] flex items-center gap-3 mt-1">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {a.shift_date} {a.start_time}–{a.end_time}</span>
                      {a.check_in_method && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {a.check_in_method}</span>}
                    </p>
                  </div>
                  <StatusBadge status={a.assignment_status} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['on_the_way', 'check_in', 'break_start', 'break_end', 'check_out'].map((et) => {
                    const done = evs.find((e) => e.event_type === et);
                    return (
                      <span key={et} className={`text-[10px] font-semibold px-2 py-1 rounded-full ${done ? 'bg-[#2E1A47] text-white' : 'bg-[#F7F5FB] text-[#667085]'}`}>
                        {done && <Clock className="w-2.5 h-2.5 inline mr-1" />}{EVENT_LABELS[et]}{done ? ` ${new Date(done.event_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}` : ''}
                      </span>
                    );
                  })}
                </div>
                {last?.flagged && (
                  <div className="mt-2 bg-amber-50 rounded-lg p-2.5 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-600 mt-0.5" />
                    <p className="text-xs text-amber-700">{last.flag_reason || 'Flagged event'}</p>
                  </div>
                )}
                {override === a.id ? (
                  <div className="mt-3 pt-3 border-t border-[#E6E8EF] space-y-2">
                    <select value={overrideReason === '' ? '' : overrideReason} onChange={() => {}} className="hidden" />
                    <input value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} placeholder="Reason for manual override…" className="w-full px-3 py-2 rounded-lg border border-[#E6E8EF] text-sm" />
                    <div className="flex gap-2">
                      {['check_in', 'break_start', 'break_end', 'check_out'].map((et) => (
                        <button key={et} onClick={() => supervisorOverride(a, et)} disabled={!overrideReason.trim()} className="px-3 py-1.5 rounded-lg bg-[#2E1A47] text-white text-xs font-semibold disabled:opacity-50">{EVENT_LABELS[et]}</button>
                      ))}
                      <button onClick={() => { setOverride(null); setOverrideReason(''); }} className="px-3 py-1.5 rounded-lg bg-white border border-[#E6E8EF] text-[#667085] text-xs font-semibold ml-auto">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => setOverride(a.id)} className="mt-3 text-xs font-semibold text-[#2E1A47]">Supervisor override</button>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </Page>
  );
}