import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { Clock, Check, X, AlertTriangle, User, Calendar } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

const TABS = [
  { key: 'completed', label: 'Pending Review' },
  { key: 'approved', label: 'Approved' },
  { key: 'disputed', label: 'Disputed' },
];

export default function FacilityTimesheets() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [facility, setFacility] = useState(null);
  const [timesheets, setTimesheets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('completed');
  const [disputeId, setDisputeId] = useState(null);
  const [disputeNote, setDisputeNote] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const me = await api.auth.me();
        const facs = await api.entities.Facility.filter({ created_by_id: me.id });
        const myFacility = facs?.[0] || null;
        setFacility(myFacility);
        if (myFacility) {
          const ts = await api.entities.Timesheet.filter(
            { facility_id: myFacility.id, status: { $in: ['completed', 'submitted', 'approved', 'disputed'] } },
            '-shift_date'
          );
          setTimesheets(ts || []);
        }
      } catch (e) {
        setTimesheets([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function handleApprove(timesheet) {
    try {
      await api.entities.Timesheet.update(timesheet.id, {
        status: 'approved',
        facility_confirmed: true,
        facility_confirmed_at: new Date().toISOString(),
      });
      setTimesheets(ts => ts.map(t => t.id === timesheet.id ? { ...t, status: 'approved', facility_confirmed: true } : t));
      toast({ title: 'Timesheet approved', description: `${timesheet.caregiver_name}'s hours confirmed.` });
    } catch (e) {
      toast({ title: 'Approval failed', variant: 'destructive' });
    }
  }

  async function handleDispute(timesheet) {
    try {
      await api.entities.Timesheet.update(timesheet.id, {
        status: 'disputed',
        notes: disputeNote,
      });
      setTimesheets(ts => ts.map(t => t.id === timesheet.id ? { ...t, status: 'disputed', notes: disputeNote } : t));
      setDisputeId(null);
      setDisputeNote('');
      toast({ title: 'Timesheet disputed', description: 'The caregiver has been notified.' });
    } catch (e) {
      toast({ title: 'Could not dispute', variant: 'destructive' });
    }
  }

  const filtered = timesheets.filter(t => {
    if (tab === 'completed') return ['completed', 'submitted'].includes(t.status);
    return t.status === tab;
  });

  const counts = {
    completed: timesheets.filter(t => ['completed', 'submitted'].includes(t.status)).length,
    approved: timesheets.filter(t => t.status === 'approved').length,
    disputed: timesheets.filter(t => t.status === 'disputed').length,
  };

  if (loading) {
    return <div className="p-6 text-center text-[#667085]">Loading timesheets…</div>;
  }

  if (!facility) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-full bg-[#F7F5FB] flex items-center justify-center mx-auto mb-4"><Clock className="w-7 h-7 text-[#2E1A47]" /></div>
          <p className="font-semibold text-[#172033]">No facility profile found</p>
          <p className="text-sm text-[#667085] mt-1">Complete your facility setup to review timesheets.</p>
          <button onClick={() => navigate('/facility/setup')} className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold">
            Set up facility profile
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-[#172033]">Timesheets</h1>
        <p className="text-sm text-[#667085]">Review and approve completed shift timesheets from caregivers.</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <SummaryCard icon="⏳" label="Pending Review" value={counts.completed} color="text-[#0288D1]" bg="bg-blue-50" />
        <SummaryCard icon="✅" label="Approved" value={counts.approved} color="text-[#159447]" bg="bg-green-50" />
        <SummaryCard icon="⚠️" label="Disputed" value={counts.disputed} color="text-[#D93045]" bg="bg-red-50" />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-5 overflow-x-auto zey-no-scrollbar pb-1">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition-colors flex items-center gap-2 ${
              tab === t.key ? 'bg-[#2E1A47] text-white' : 'bg-white text-[#667085] border border-[#E6E8EF]'
            }`}
          >
            {t.label}
            <span className={`text-xs px-1.5 py-0.5 rounded-full ${tab === t.key ? 'bg-white/20' : 'bg-[#F7F5FB]'}`}>{counts[t.key]}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-full bg-[#F7F5FB] flex items-center justify-center mx-auto mb-4"><Clock className="w-7 h-7 text-[#2E1A47]" /></div>
          <p className="font-semibold text-[#172033]">No timesheets in this category</p>
          <p className="text-sm text-[#667085] mt-1">
            {tab === 'completed' ? 'Completed timesheets from caregivers will appear here for approval.' : 'Nothing here yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(t => (
            <div key={t.id} className="bg-white rounded-2xl border border-[#E6E8EF] p-4">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#2E1A47] to-[#5A2AA8] flex items-center justify-center text-white font-semibold shrink-0">
                  {t.caregiver_name?.split(' ').map(n => n[0]).join('').slice(0, 2) || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-[#172033]">{t.caregiver_name}</p>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="text-sm text-[#667085]">{t.position} · {t.facility_name}</p>
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-[#667085]">
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {t.shift_date || '—'}</span>
                    {t.clock_in_time && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(t.clock_in_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                        {t.clock_out_time && ` → ${new Date(t.clock_out_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 py-3 border-t border-[#E6E8EF]">
                <Stat label="Hours Worked" value={`${(t.hours_worked || 0).toFixed(1)}h`} />
                <Stat label="Break" value={`${t.break_minutes || 0} min`} />
                <Stat label="Net Pay" value={`$${(t.net_pay || 0).toFixed(0)}`} color="text-[#159447]" />
              </div>

              {t.notes && t.status === 'disputed' && (
                <div className="mt-2 bg-red-50 rounded-lg p-2.5">
                  <p className="text-xs font-semibold text-[#D93045] mb-0.5">Dispute Note</p>
                  <p className="text-xs text-[#667085]">{t.notes}</p>
                </div>
              )}

              {disputeId === t.id && (
                <div className="mt-2 bg-[#F7F5FB] rounded-lg p-3">
                  <textarea
                    value={disputeNote}
                    onChange={e => setDisputeNote(e.target.value)}
                    placeholder="Reason for dispute (e.g. incorrect hours, didn't show up, etc.)"
                    className="w-full text-sm border border-[#E6E8EF] rounded-lg p-2 focus:outline-none focus:border-[#2E1A47] resize-none"
                    rows={2}
                  />
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => handleDispute(t)} disabled={!disputeNote.trim()} className="flex-1 px-3 py-2 rounded-lg bg-red-500 text-white text-sm font-semibold disabled:opacity-50">Submit Dispute</button>
                    <button onClick={() => { setDisputeId(null); setDisputeNote(''); }} className="px-3 py-2 rounded-lg bg-white border border-[#E6E8EF] text-sm font-semibold text-[#667085]">Cancel</button>
                  </div>
                </div>
              )}

              {['completed', 'submitted'].includes(t.status) && disputeId !== t.id && (
                <div className="flex gap-2 pt-2 border-t border-[#E6E8EF]">
                  <button onClick={() => handleApprove(t)} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#159447] text-white text-sm font-semibold hover:bg-[#0E7A33]">
                    <Check className="w-4 h-4" /> Approve
                  </button>
                  <button onClick={() => setDisputeId(t.id)} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 text-[#D93045] text-sm font-semibold hover:bg-red-100">
                    <AlertTriangle className="w-4 h-4" /> Dispute
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SummaryCard({ icon, label, value, color, bg }) {
  return (
    <div className={`${bg} rounded-xl p-3 text-center`}>
      <div className="text-lg">{icon}</div>
      <p className={`text-lg font-bold ${color} mt-0.5`}>{value}</p>
      <p className="text-[10px] text-[#667085]">{label}</p>
    </div>
  );
}

function Stat({ label, value, color }) {
  return (
    <div className="text-center">
      <p className="text-[10px] text-[#667085]">{label}</p>
      <p className={`text-sm font-bold ${color || 'text-[#172033]'}`}>{value}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    completed: 'bg-blue-100 text-[#0288D1]',
    submitted: 'bg-blue-100 text-blue-600',
    approved: 'bg-green-100 text-[#159447]',
    disputed: 'bg-red-100 text-[#D93045]',
  };
  const labels = { completed: 'Pending', submitted: 'Submitted', approved: 'Approved', disputed: 'Disputed' };
  return <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${styles[status] || 'bg-gray-100 text-gray-500'}`}>{labels[status] || status}</span>;
}