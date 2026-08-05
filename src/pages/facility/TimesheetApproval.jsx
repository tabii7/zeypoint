import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, StatusBadge } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { ClipboardCheck, Check, AlertTriangle, X, Clock, Calendar } from 'lucide-react';

const TABS = [
  { key: 'pending', label: 'Pending' },
  { key: 'correction', label: 'Correction Requested' },
  { key: 'disputed', label: 'Disputed' },
  { key: 'approved', label: 'Approved' },
  { key: 'all', label: 'All' },
];

export default function TimesheetApproval() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { facility } = useFacility();
  const [timesheets, setTimesheets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('pending');
  const [disputeId, setDisputeId] = useState(null);
  const [disputeNote, setDisputeNote] = useState('');

  useEffect(() => {
    if (!facility) return;
    (async () => {
      try {
        const ts = await api.entities.Timesheet.filter({ facility_id: facility.id }, '-shift_date');
        setTimesheets((ts || []).filter(notFictional));
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  const approve = async (t) => {
    try {
      await api.entities.Timesheet.update(t.id, { status: 'approved', facility_confirmed: true, facility_confirmed_at: new Date().toISOString() });
      await api.entities.TimesheetApproval.create({ timesheet_id: t.id, approver_id: facility.id, approver_role: 'facility', decision: 'approved', decided_at: new Date().toISOString(), locked: true });
      await api.entities.AuditLog.create({ actor_id: facility.id, action: 'timesheet_approved', entity_type: 'Timesheet', entity_id: t.id, reason: 'Facility approved timecard' });
      setTimesheets((p) => p.map((x) => (x.id === t.id ? { ...x, status: 'approved', facility_confirmed: true } : x)));
      toast({ title: 'Timesheet approved', description: `${t.caregiver_name}'s hours confirmed. Payment is not released automatically.` });
    } catch (e) {
      toast({ title: 'Approval failed', description: e.message, variant: 'destructive' });
    }
  };

  const requestCorrection = async (t) => {
    try {
      await api.entities.Timesheet.update(t.id, { status: 'disputed', notes: 'Correction requested by facility' });
      await api.entities.TimesheetApproval.create({ timesheet_id: t.id, approver_id: facility.id, approver_role: 'facility', decision: 'request_correction', decided_at: new Date().toISOString(), comments: 'Correction requested' });
      setTimesheets((p) => p.map((x) => (x.id === t.id ? { ...x, status: 'disputed', notes: 'Correction requested' } : x)));
      toast({ title: 'Correction requested', description: 'The caregiver has been notified to review their timecard.' });
    } catch (e) {
      toast({ title: 'Action failed', description: e.message, variant: 'destructive' });
    }
  };

  const dispute = async (t) => {
    if (!disputeNote.trim()) return;
    try {
      await api.entities.Timesheet.update(t.id, { status: 'disputed', notes: disputeNote });
      await api.entities.Dispute.create({ related_type: 'timesheet', related_id: t.id, timesheet_id: t.id, raised_by: facility.id, raised_by_name: facility.display_name || facility.organization_name, raised_by_role: 'facility', raised_at: new Date().toISOString(), category: 'timesheet', description: disputeNote, status: 'open' });
      await api.entities.AuditLog.create({ actor_id: facility.id, action: 'timesheet_disputed', entity_type: 'Timesheet', entity_id: t.id, reason: disputeNote });
      setTimesheets((p) => p.map((x) => (x.id === t.id ? { ...x, status: 'disputed', notes: disputeNote } : x)));
      setDisputeId(null); setDisputeNote('');
      toast({ title: 'Timesheet disputed', description: 'A dispute case has been opened.' });
    } catch (e) {
      toast({ title: 'Could not dispute', description: e.message, variant: 'destructive' });
    }
  };

  const inTab = (t) => {
    if (tab === 'pending') return ['completed', 'submitted'].includes(t.status);
    if (tab === 'correction') return t.status === 'disputed' && t.notes === 'Correction requested by facility';
    if (tab === 'disputed') return t.status === 'disputed';
    if (tab === 'approved') return t.status === 'approved';
    return true;
  };
  const filtered = timesheets.filter(inTab);
  const counts = {
    pending: timesheets.filter((t) => ['completed', 'submitted'].includes(t.status)).length,
    correction: timesheets.filter((t) => t.status === 'disputed' && t.notes === 'Correction requested by facility').length,
    disputed: timesheets.filter((t) => t.status === 'disputed').length,
    approved: timesheets.filter((t) => t.status === 'approved').length,
    all: timesheets.length,
  };

  if (loading) return <Page><LoadingState label="Loading timesheets…" /></Page>;
  if (!facility) return <Page><EmptyState icon={ClipboardCheck} title="No facility profile" message="Complete setup to review timesheets." action={<button onClick={() => navigate('/facility/setup')} className="px-4 py-2 bg-[#2E1A47] text-white rounded-lg text-sm font-semibold">Set up</button>} /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Timesheet Approval" subtitle="Review completed timecards. Approving does not release payment." />

      <div className="flex gap-2 mb-5 overflow-x-auto zey-no-scrollbar pb-1">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap flex items-center gap-2 ${tab === t.key ? 'bg-[#2E1A47] text-white' : 'bg-white text-[#667085] border border-[#E6E8EF]'}`}>
            {t.label}<span className={`text-xs px-1.5 py-0.5 rounded-full ${tab === t.key ? 'bg-white/20' : 'bg-[#F7F5FB]'}`}>{counts[t.key]}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="No timesheets here" message="Completed timecards from caregivers will appear here for approval." />
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => (
            <Card key={t.id}>
              <div className="flex items-start gap-3 mb-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#2E1A47] to-[#5A2AA8] flex items-center justify-center text-white font-semibold shrink-0">
                  {t.caregiver_name?.split(' ').map((n) => n[0]).join('').slice(0, 2) || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-[#172033]">{t.caregiver_name}</p>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="text-sm text-[#667085]">{t.position} · {t.facility_name}</p>
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-[#667085]">
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {t.shift_date || '—'}</span>
                    {t.clock_in_time && <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(t.clock_in_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}{t.clock_out_time ? ` → ${new Date(t.clock_out_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}` : ''}</span>}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 py-3 border-t border-[#E6E8EF]">
                <div className="text-center"><p className="text-[10px] text-[#667085]">Hours</p><p className="text-sm font-bold text-[#172033]">{(t.hours_worked || 0).toFixed(1)}h</p></div>
                <div className="text-center"><p className="text-[10px] text-[#667085]">Break</p><p className="text-sm font-bold text-[#172033]">{t.break_minutes || 0}m</p></div>
                <div className="text-center"><p className="text-[10px] text-[#667085]">Amount</p><p className="text-sm font-bold text-[#159447]">${(t.net_pay || t.gross_pay || 0).toFixed(0)}</p></div>
              </div>
              {t.status === 'disputed' && t.notes && (
                <div className="mt-2 bg-red-50 rounded-lg p-2.5"><p className="text-xs font-semibold text-[#D93045] mb-0.5">Dispute / Correction</p><p className="text-xs text-[#667085]">{t.notes}</p></div>
              )}
              {disputeId === t.id && (
                <div className="mt-2 bg-[#F7F5FB] rounded-lg p-3">
                  <textarea value={disputeNote} onChange={(e) => setDisputeNote(e.target.value)} placeholder="Reason for dispute…" className="w-full text-sm border border-[#E6E8EF] rounded-lg p-2 focus:outline-none focus:border-[#2E1A47] resize-none" rows={2} />
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => dispute(t)} disabled={!disputeNote.trim()} className="flex-1 px-3 py-2 rounded-lg bg-red-500 text-white text-sm font-semibold disabled:opacity-50">Submit Dispute</button>
                    <button onClick={() => { setDisputeId(null); setDisputeNote(''); }} className="px-3 py-2 rounded-lg bg-white border border-[#E6E8EF] text-sm font-semibold text-[#667085]">Cancel</button>
                  </div>
                </div>
              )}
              {['completed', 'submitted'].includes(t.status) && disputeId !== t.id && (
                <div className="flex gap-2 pt-2 border-t border-[#E6E8EF]">
                  <button onClick={() => approve(t)} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#159447] text-white text-sm font-semibold"><Check className="w-4 h-4" /> Approve</button>
                  <button onClick={() => requestCorrection(t)} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-50 text-amber-700 text-sm font-semibold">Request Correction</button>
                  <button onClick={() => setDisputeId(t.id)} className="px-3 py-2 rounded-lg bg-red-50 text-[#D93045] text-sm font-semibold"><AlertTriangle className="w-4 h-4" /></button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}