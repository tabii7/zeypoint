import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, StatusBadge, StatCard } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { CalendarPlus, Search, Clock, DollarSign, Users, LayoutList, Grid as GridIcon, X, Copy, Zap, Sparkles } from 'lucide-react';

export default function OpenShifts() {
  const { toast } = useToast();
  const { facility } = useFacility();
  const [shifts, setShifts] = useState([]);
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('open');
  const [view, setView] = useState('card');

  useEffect(() => {
    if (!facility) return;
    (async () => {
      try {
        const [s, a] = await Promise.all([
          api.entities.Shift.filter({ facility_id: facility.id }, '-date').catch(() => []),
          api.entities.ShiftApplication.filter({ facility_id: facility.id }).catch(() => []),
        ]);
        setShifts((s || []).filter(notFictional));
        setApps(a || []);
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  const reload = async () => {
    const s = await api.entities.Shift.filter({ facility_id: facility.id }, '-date');
    setShifts(s.filter(notFictional));
  };

  const cancelShift = async (shift) => {
    if (!confirm('Cancel this shift? Caregivers will be notified.')) return;
    try {
      await api.entities.Shift.update(shift.id, { status: 'cancelled_by_facility' });
      await reload();
      toast({ title: 'Shift cancelled' });
    } catch (e) {
      toast({ title: 'Could not cancel', description: e.message, variant: 'destructive' });
    }
  };

  const duplicate = async (shift) => {
    try {
      const { id, created_date, updated_date, created_by_id, ...rest } = shift;
      await api.entities.Shift.create({ ...rest, status: 'draft', filled: 0, published_at: undefined, date: '', fictional: false });
      toast({ title: 'Shift duplicated as draft', description: 'Edit the date and publish from Open Shifts.' });
      await reload();
    } catch (e) {
      toast({ title: 'Could not duplicate', description: e.message, variant: 'destructive' });
    }
  };

  const filtered = shifts.filter((s) => {
    if (filter === 'open' && !['draft', 'published', 'accepting_applications', 'partially_filled'].includes(s.status)) return false;
    if (filter === 'filled' && s.status !== 'filled' && s.status !== 'assigned') return false;
    if (filter === 'completed' && !['completed', 'timesheet_submitted', 'timesheet_approved', 'paid'].includes(s.status)) return false;
    if (filter === 'cancelled' && !['cancelled_by_facility', 'cancelled_by_caregiver', 'no_show', 'administratively_closed'].includes(s.status)) return false;
    if (query && !`${s.position} ${s.department || ''} ${s.facility_name || ''}`.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  const openCount = shifts.filter((s) => ['draft', 'published', 'accepting_applications', 'partially_filled'].includes(s.status)).length;
  const filledCount = shifts.filter((s) => ['filled', 'assigned'].includes(s.status)).length;

  if (loading) return <Page><LoadingState label="Loading shifts…" /></Page>;

  return (
    <Page max="max-w-6xl">
      <PageHeader title="Open Shifts" subtitle={facility?.display_name || facility?.organization_name}
        actions={<Link to="/facility/post" className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0288D1] text-white rounded-lg font-semibold text-sm"><CalendarPlus className="w-4 h-4" /> Post Shift</Link>} />

      <div className="grid grid-cols-3 gap-3 mb-5">
        <StatCard icon={LayoutList} label="Open" value={openCount} color="purple" />
        <StatCard icon={Users} label="Filled" value={filledCount} color="green" />
        <StatCard icon={Zap} label="Total" value={shifts.length} color="orange" />
      </div>

      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by role, unit…"
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#E6E8EF] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2E1A47]/20" />
        </div>
        <div className="flex rounded-xl border border-[#E6E8EF] overflow-hidden">
          <button onClick={() => setView('card')} className={`px-3 py-2.5 ${view === 'card' ? 'bg-[#2E1A47] text-white' : 'bg-white text-[#667085]'}`}><GridIcon className="w-4 h-4" /></button>
          <button onClick={() => setView('table')} className={`px-3 py-2.5 ${view === 'table' ? 'bg-[#2E1A47] text-white' : 'bg-white text-[#667085]'}`}><LayoutList className="w-4 h-4" /></button>
        </div>
      </div>

      <div className="flex gap-2 mb-5 overflow-x-auto zey-no-scrollbar pb-1">
        {[{ k: 'open', l: 'Open' }, { k: 'filled', l: 'Filled' }, { k: 'completed', l: 'Completed' }, { k: 'cancelled', l: 'Cancelled' }].map((t) => (
          <button key={t.k} onClick={() => setFilter(t.k)}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap ${filter === t.k ? 'bg-[#2E1A47] text-white' : 'bg-white text-[#667085] border border-[#E6E8EF]'}`}>
            {t.l}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={CalendarPlus} title="No shifts here" message="Post your first shift to start receiving applications."
          action={<Link to="/facility/post" className="inline-flex items-center gap-2 px-4 py-2 bg-[#0288D1] text-white rounded-lg font-semibold text-sm"><CalendarPlus className="w-4 h-4" /> Post a Shift</Link>} />
      ) : view === 'table' ? (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-[#667085] border-b border-[#E6E8EF]">
                <th className="py-2 pr-3">Role</th><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Time</th>
                <th className="py-2 pr-3">Rate</th><th className="py-2 pr-3">Apps</th><th className="py-2 pr-3">Filled</th><th className="py-2 pr-3">Status</th><th className="py-2 pr-3"></th>
              </tr></thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id} className="border-b border-[#E6E8EF] last:border-0">
                    <td className="py-3 pr-3 font-semibold text-[#172033]">{s.position}</td>
                    <td className="py-3 pr-3 text-[#667085]">{s.date || '—'}</td>
                    <td className="py-3 pr-3 text-[#667085]">{s.start_time}–{s.end_time}</td>
                    <td className="py-3 pr-3 text-[#667085]">${s.hourly_rate}/hr</td>
                    <td className="py-3 pr-3 text-[#667085]">{apps.filter((a) => a.shift_id === s.id).length}</td>
                    <td className="py-3 pr-3 text-[#667085]">{s.filled || 0}/{s.openings || 1}</td>
                    <td className="py-3 pr-3"><StatusBadge status={s.status} /></td>
                    <td className="py-3 pr-3"><Link to="/facility/applications" className="text-[#0288D1] font-semibold text-xs">View</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => (
            <Card key={s.id}>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-[#172033]">{s.position}</span>
                    {s.department && <span className="text-sm text-[#667085]">· {s.department}</span>}
                    {s.shift_kind === 'urgent' && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-[#D93045]">URGENT</span>}
                  </div>
                  <p className="text-sm text-[#667085] flex items-center gap-3 flex-wrap">
                    <span className="flex items-center gap-1"><CalendarPlus className="w-3.5 h-3.5" /> {s.date || 'No date'}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {s.start_time}–{s.end_time}</span>
                    <span className="flex items-center gap-1"><DollarSign className="w-3.5 h-3.5" /> {s.hourly_rate}/hr</span>
                    <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {s.filled || 0}/{s.openings || 1}</span>
                  </p>
                </div>
                <StatusBadge status={s.status} />
              </div>
              <div className="flex gap-2 pt-3 border-t border-[#E6E8EF]">
                <Link to={`/facility/match/${s.id}`} className="px-3 py-1.5 rounded-lg bg-[#0288D1] text-white text-xs font-semibold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> AI matches
                </Link>
                <Link to="/facility/applications" className="px-3 py-1.5 rounded-lg bg-[#2E1A47]/10 text-[#2E1A47] text-xs font-semibold">
                  {apps.filter((a) => a.shift_id === s.id).length} applicants
                </Link>
                <button onClick={() => duplicate(s)} className="px-3 py-1.5 rounded-lg bg-white border border-[#E6E8EF] text-[#667085] text-xs font-semibold flex items-center gap-1"><Copy className="w-3.5 h-3.5" /> Duplicate</button>
                <button onClick={() => cancelShift(s)} className="px-3 py-1.5 rounded-lg bg-red-50 text-[#D93045] text-xs font-semibold flex items-center gap-1 ml-auto"><X className="w-3.5 h-3.5" /> Cancel</button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}