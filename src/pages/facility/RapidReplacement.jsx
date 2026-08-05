import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, StatusBadge } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { Zap, AlertTriangle, Loader2, Star } from 'lucide-react';

export default function RapidReplacement() {
  const { toast } = useToast();
  const { facility } = useFacility();
  const [assignments, setAssignments] = useState([]);
  const [requests, setRequests] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bonus, setBonus] = useState({});
  const [dispatching, setDispatching] = useState(null);
  const [emergency, setEmergency] = useState({});

  useEffect(() => {
    if (!facility) return;
    (async () => {
      try {
        const [asg, req, fav] = await Promise.all([
          api.entities.ShiftAssignment.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.ReplacementRequest.filter({ facility_id: facility.id }, '-requested_at').catch(() => []),
          api.entities.FavoriteCaregiver.filter({ organization_id: facility.id }).catch(() => []),
        ]);
        setAssignments((asg || []).filter(notFictional));
        setRequests((req || []).filter(notFictional));
        setFavorites(fav || []);
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  const atRisk = assignments.filter((a) => ['at_risk', 'no_show'].includes(a.assignment_status) || a.assignment_status === 'cancelled_by_caregiver');

  const requestReplacement = async (a) => {
    try {
      await api.entities.ShiftAssignment.update(a.id, { assignment_status: 'at_risk' });
      const req = await api.entities.ReplacementRequest.create({
        assignment_id: a.id, shift_id: a.shift_id, facility_id: facility.id, organization_id: facility.id,
        original_caregiver_user_id: a.caregiver_user_id, original_caregiver_name: a.caregiver_name,
        facility_name: facility.display_name || facility.organization_name, position: a.position,
        shift_date: a.shift_date, start_time: a.start_time, reason: a.assignment_status === 'no_show' ? 'no_show' : 'late',
        requested_by: facility.id, requested_at: new Date().toISOString(), priority: 'urgent',
        bonus_amount: Number(bonus[a.id] || 0), status: 'open',
      });
      await api.entities.AuditLog.create({ actor_id: facility.id, action: 'replacement_requested', entity_type: 'ShiftAssignment', entity_id: a.id, reason: `Urgent replacement for ${a.caregiver_name}` });
      setRequests((p) => [req, ...p]);
      setAssignments((p) => p.map((x) => (x.id === a.id ? { ...x, assignment_status: 'at_risk' } : x)));
      toast({ title: 'Replacement requested', description: 'Eligible backups notified. Original assignment preserved.' });
    } catch (e) {
      toast({ title: 'Could not request', description: e.message, variant: 'destructive' });
    }
  };

  const assignReplacement = async (req, caregiver) => {
    try {
      const newAsg = await api.entities.ShiftAssignment.create({
        shift_id: req.shift_id, caregiver_user_id: caregiver.caregiver_user_id, caregiver_name: caregiver.caregiver_name,
        caregiver_profession: caregiver.caregiver_profession, facility_id: facility.id, facility_name: facility.display_name || facility.organization_name,
        organization_id: facility.id, position: req.position, shift_date: req.shift_date, start_time: req.start_time,
        hourly_rate: 0, bonus: req.bonus_amount || 0, assignment_status: 'assigned', assigned_by: facility.id, assigned_at: new Date().toISOString(),
      });
      await api.entities.ReplacementRequest.update(req.id, { status: 'assigned', replacement_assignment_id: newAsg.id });
      await api.entities.AuditLog.create({ actor_id: facility.id, action: 'replacement_assigned', entity_type: 'ReplacementRequest', entity_id: req.id, after: { replacement_assignment_id: newAsg.id } });
      setRequests((p) => p.map((x) => (x.id === req.id ? { ...x, status: 'assigned', replacement_assignment_id: newAsg.id } : x)));
      toast({ title: 'Replacement assigned', description: `${caregiver.caregiver_name} assigned. No duplicate payment for the original caregiver.` });
    } catch (e) {
      toast({ title: 'Assignment failed', description: e.message, variant: 'destructive' });
    }
  };

  const dispatchEmergency = async (a) => {
    setDispatching(a.id);
    try {
      const res = await api.functions.invoke('dispatchEmergencyStaffing', { shift_id: a.shift_id, assignment_id: a.id });
      const data = res.data || res;
      setEmergency((p) => ({ ...p, [a.id]: data }));
      setAssignments((prev) => prev.map((x) => (x.id === a.id ? { ...x, assignment_status: 'replacement_requested' } : x)));
      toast({ title: '⚡ Emergency dispatched', description: `${data.notified || 0} qualified caregivers notified · top ETA ${data.eta_minutes || '—'} min` });
    } catch (e) {
      toast({ title: 'Dispatch failed', description: e.message, variant: 'destructive' });
    } finally {
      setDispatching(null);
    }
  };

  if (loading) return <Page><LoadingState label="Loading replacement center…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Rapid Replacement" subtitle="Handle at-risk, late and no-show shifts. Original records are preserved — no double payment." />

      {atRisk.length > 0 && (
        <Card title="At-Risk Assignments" className="mb-5">
          <div className="space-y-3">
            {atRisk.map((a) => (
              <div key={a.id} className="rounded-xl bg-amber-50 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#172033]">{a.caregiver_name} · {a.position}</p>
                    <p className="text-xs text-[#667085]">{a.shift_date} {a.start_time} · <span className="text-[#D93045]">{a.assignment_status.replace(/_/g, ' ')}</span></p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="number" placeholder="Bonus $" value={bonus[a.id] || ''} onChange={(e) => setBonus((b) => ({ ...b, [a.id]: e.target.value }))} className="w-20 px-2 py-1.5 rounded-lg border border-[#E6E8EF] text-sm" />
                    <button onClick={() => requestReplacement(a)} className="px-3 py-1.5 rounded-lg bg-[#2E1A47] text-white text-xs font-semibold flex items-center gap-1">Request</button>
                    <button onClick={() => dispatchEmergency(a)} disabled={dispatching === a.id} className="px-3 py-1.5 rounded-lg bg-[#D93045] text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-60">
                      {dispatching === a.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />} Emergency
                    </button>
                  </div>
                </div>
                {emergency[a.id] && <EmergencyResults data={emergency[a.id]} />}
              </div>
            ))}
          </div>
        </Card>
      )}

      {requests.length === 0 ? (
        <EmptyState icon={Zap} title="No replacement requests" message="When a caregiver is late, cancels or no-shows, request a replacement here. Favorite caregivers are offered first." />
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <Card key={r.id}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-bold text-[#172033]">{r.position} · {r.shift_date} {r.start_time}</p>
                  <p className="text-xs text-[#667085]">Original: {r.original_caregiver_name} · Reason: {r.reason.replace(/_/g, ' ')}{r.bonus_amount ? ` · $${r.bonus_amount} urgency bonus` : ''}</p>
                </div>
                <StatusBadge status={r.status} />
              </div>
              {r.status === 'open' && (
                <div className="pt-3 border-t border-[#E6E8EF]">
                  <p className="text-xs font-semibold text-[#667085] mb-2 flex items-center gap-1"><Star className="w-3.5 h-3.5 text-[#0288D1]" /> Favorite caregivers first</p>
                  {favorites.length === 0 ? (
                    <p className="text-xs text-[#667085]">No favorites yet. Add caregivers from the directory to prioritize them for replacements.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {favorites.map((f) => (
                        <button key={f.id} onClick={() => assignReplacement(r, f)} className="px-3 py-1.5 rounded-lg bg-[#2E1A47]/10 text-[#2E1A47] text-xs font-semibold">{f.caregiver_name}</button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}

function EmergencyResults({ data }) {
  const top = (data.top_candidates || []).slice(0, 6);
  return (
    <div className="mt-3 rounded-xl border border-[#D93045]/30 bg-white p-3">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-bold text-[#D93045] flex items-center gap-1"><Zap className="w-3.5 h-3.5" /> Emergency dispatch</p>
        <span className="text-[11px] font-semibold text-[#667085]">{data.notified || 0} notified · top ETA {data.eta_minutes || '—'} min</span>
      </div>
      <p className="text-[11px] text-[#667085] mb-2">Ranked qualified caregivers — first to accept auto-books the shift.</p>
      {top.length === 0 ? (
        <p className="text-xs text-[#667085]">No eligible caregivers found. Try increasing the bonus or expanding the shift requirements.</p>
      ) : (
        <div className="space-y-1.5">
          {top.map((c, i) => (
            <div key={c.user_id} className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-5 h-5 rounded-full bg-[#2E1A47]/10 text-[#2E1A47] font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                <span className="font-semibold text-[#172033] truncate">{c.name}</span>
                {c.is_favorite && <Star className="w-3 h-3 text-[#FFC107] fill-[#FFC107] shrink-0" />}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[#667085]">{c.distance_miles != null ? `${c.distance_miles.toFixed(1)} mi` : ''}</span>
                <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-[#0288D1]/10 text-[#0288D1]">{c.score}%</span>
                <span className="text-[11px] font-semibold text-[#159447]">{c.eta_minutes}m</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}