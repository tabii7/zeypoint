import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, StatCard, LoadingState, EmptyState, StatusBadge } from '@/components/zeypoint/FacilityShell';
import {
  ClipboardList, AlertTriangle, UserCheck, Activity, Clock, UserX, Zap, ClipboardCheck,
  AlertOctagon, Receipt, DollarSign, TrendingUp, CalendarPlus, CalendarDays, ArrowRight, Bell,
} from 'lucide-react';

const todayStr = () => new Date().toISOString().slice(0, 10);
const inMonth = (d) => d && d.slice(0, 7) === new Date().toISOString().slice(0, 7);
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

export default function OperationsDashboard() {
  const { facility, user } = useFacility();
  const [shifts, setShifts] = useState([]);
  const [apps, setApps] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [replacements, setReplacements] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!facility) return;
    (async () => {
      try {
        const [s, a, asg, ts, inv, rep, pay] = await Promise.all([
          api.entities.Shift.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.ShiftApplication.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.ShiftAssignment.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.Timesheet.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.FacilityInvoice.filter({ organization_id: facility.id }).catch(() => []),
          api.entities.ReplacementRequest.filter({ facility_id: facility.id }).catch(() => []),
          api.entities.CaregiverPayment.filter({}).catch(() => []),
        ]);
        setShifts((s || []).filter(notFictional));
        setApps((a || []).filter(notFictional));
        setAssignments(asg || []);
        setTimesheets((ts || []).filter(notFictional));
        setInvoices((inv || []).filter(notFictional));
        setReplacements(rep || []);
        setPayments((pay || []).filter((p) => p.facility_name === (facility.display_name || facility.organization_name) && notFictional(p)));
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  if (loading) return <Page><LoadingState label="Loading operations…" /></Page>;

  const t = todayStr();
  const openShifts = shifts.filter((s) => ['published', 'accepting_applications', 'partially_filled'].includes(s.status));
  const urgentUnfilled = openShifts.filter((s) => (s.openings || 0) > (s.filled || 0) && (s.shift_kind === 'urgent' || s.shift_type === 'Night'));
  const todayAssignments = assignments.filter((a) => a.shift_date === t);
  const filledToday = todayAssignments.filter((a) => ['assigned', 'confirmed', 'completed', 'checked_in', 'in_progress'].includes(a.assignment_status)).length;
  const workingNow = todayAssignments.filter((a) => ['checked_in', 'in_progress'].includes(a.assignment_status)).length;
  const late = todayAssignments.filter((a) => ['at_risk'].includes(a.assignment_status)).length;
  const noShow = assignments.filter((a) => a.assignment_status === 'no_show').length;
  const pendingTs = timesheets.filter((x) => ['completed', 'submitted'].includes(x.status)).length;
  const disputedTs = timesheets.filter((x) => x.status === 'disputed').length;
  const outstandingInv = invoices.filter((i) => ['issued', 'partially_paid', 'past_due'].includes(i.status));
  const mtdCost = payments.filter((p) => inMonth(p.paid_at || p.period_end)).reduce((sum, p) => sum + (p.gross_amount || 0), 0);
  const totalOpenings = shifts.reduce((s, x) => s + (x.openings || 0), 0);
  const totalFilled = shifts.reduce((s, x) => s + (x.filled || 0), 0);
  const fillRate = totalOpenings ? Math.round((totalFilled / totalOpenings) * 100) : 0;

  const todayTimeline = shifts.filter((s) => s.date === t).sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));
  const weekDays = [0, 1, 2, 3, 4, 5, 6].map((n) => {
    const date = addDays(n);
    const dayShifts = shifts.filter((s) => s.date === date);
    const dayAssign = assignments.filter((a) => a.shift_date === date);
    return { date, total: dayShifts.length, covered: dayAssign.length, uncovered: Math.max(0, dayShifts.reduce((s, x) => s + (x.openings || 0), 0) - dayAssign.length) };
  });

  const pendingActions = [
    { label: `${pendingTs} timesheets to review`, to: '/facility/timesheets', icon: ClipboardCheck, show: pendingTs > 0 },
    { label: `${apps.filter((a) => a.application_status === 'applied').length} applications to review`, to: '/facility/applications', icon: UserCheck, show: apps.some((a) => a.application_status === 'applied') },
    { label: `${replacements.filter((r) => r.status === 'open').length} replacement requests`, to: '/facility/replacement', icon: Zap, show: replacements.some((r) => r.status === 'open') },
    { label: `${outstandingInv.length} outstanding invoices`, to: '/facility/invoices', icon: Receipt, show: outstandingInv.length > 0 },
  ].filter((p) => p.show);

  return (
    <Page max="max-w-7xl">
      <PageHeader
        title="Operations Dashboard"
        logoUrl={facility?.photo_url}
        subtitle={facility ? `${facility.display_name || facility.organization_name} · ${facility.city || ''}${facility.city ? ', ' : ''}${facility.state || ''}` : ''}
        actions={
          <>
            <Link to="/facility/post" className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0288D1] text-white rounded-lg font-semibold text-sm"><CalendarPlus className="w-4 h-4" /> Post Shift</Link>
            <Link to="/facility/calendar" className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#E6E8EF] text-[#172033] rounded-lg font-semibold text-sm"><CalendarDays className="w-4 h-4" /> Calendar</Link>
          </>
        }
      />

      {/* KPI grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={ClipboardList} label="Open Shifts" value={openShifts.length} color="purple" />
        <StatCard icon={AlertTriangle} label="Urgent Unfilled" value={urgentUnfilled.length} color="red" />
        <StatCard icon={UserCheck} label="Filled Today" value={filledToday} color="green" />
        <StatCard icon={Activity} label="Working Now" value={workingNow} color="blue" />
        <StatCard icon={Clock} label="Late Arrivals" value={late} color="orange" />
        <StatCard icon={UserX} label="No-Shows" value={noShow} color="red" />
        <StatCard icon={Zap} label="Replacements" value={replacements.filter((r) => r.status === 'open').length} color="orange" />
        <StatCard icon={ClipboardCheck} label="Pending Timesheets" value={pendingTs} color="purple" />
        <StatCard icon={AlertOctagon} label="Disputed Timesheets" value={disputedTs} color="red" />
        <StatCard icon={Receipt} label="Outstanding Invoices" value={outstandingInv.length} color="blue" />
        <StatCard icon={DollarSign} label="MTD Staffing Cost" value={`$${mtdCost.toFixed(0)}`} color="green" />
        <StatCard icon={TrendingUp} label="Fill Rate" value={`${fillRate}%`} color="purple" />
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Today timeline */}
        <Card title="Today's Shift Timeline" className="lg:col-span-2" action={<Link to="/facility/active" className="text-sm font-semibold text-[#0288D1] flex items-center gap-1">Live view <ArrowRight className="w-4 h-4" /></Link>}>
          {todayTimeline.length === 0 ? (
            <EmptyState icon={CalendarDays} title="No shifts scheduled today" message="Post a shift or check your calendar for upcoming coverage." action={<Link to="/facility/post" className="inline-flex items-center gap-2 px-4 py-2 bg-[#0288D1] text-white rounded-lg font-semibold text-sm"><CalendarPlus className="w-4 h-4" /> Post a Shift</Link>} />
          ) : (
            <div className="space-y-2">
              {todayTimeline.map((s) => {
                const asg = assignments.filter((a) => a.shift_id === s.id);
                return (
                  <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl border border-[#E6E8EF]">
                    <div className="text-center w-14 shrink-0">
                      <p className="text-xs font-bold text-[#2E1A47]">{s.start_time}</p>
                      <p className="text-[10px] text-[#667085]">{s.end_time}</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-[#172033]">{s.position} {s.department ? `· ${s.department}` : ''}</p>
                      <p className="text-xs text-[#667085]">{asg.length} assigned · {s.openings || 0} openings</p>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Urgent alerts / pending actions */}
        <Card title="Alerts & Pending Actions" action={<Bell className="w-4 h-4 text-[#667085]" />}>
          {pendingActions.length === 0 ? (
            <EmptyState icon={Bell} title="All clear" message="No urgent actions right now." />
          ) : (
            <div className="space-y-2">
              {pendingActions.map((p, i) => (
                <Link key={i} to={p.to} className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F5FB] hover:bg-[#EDE7F5] transition-colors">
                  <p.icon className="w-5 h-5 text-[#0288D1]" />
                  <span className="text-sm font-semibold text-[#172033]">{p.label}</span>
                  <ArrowRight className="w-4 h-4 text-[#667085] ml-auto" />
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* 7-day coverage */}
        <Card title="7-Day Coverage" className="lg:col-span-2" action={<Link to="/facility/coverage" className="text-sm font-semibold text-[#0288D1] flex items-center gap-1">Coverage board <ArrowRight className="w-4 h-4" /></Link>}>
          <div className="grid grid-cols-7 gap-2">
            {weekDays.map((d) => {
              const max = Math.max(1, ...weekDays.map((x) => x.total));
              return (
                <div key={d.date} className="text-center">
                  <p className="text-[10px] text-[#667085] mb-1">{new Date(d.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })[0]}</p>
                  <div className="h-24 rounded-lg bg-[#F7F5FB] relative overflow-hidden flex flex-col justify-end">
                    {d.total > 0 && <div className="bg-[#2E1A47]/20" style={{ height: `${(d.total / max) * 100}%` }} />}
                    {d.covered > 0 && <div className="bg-[#159447] absolute bottom-0 inset-x-0" style={{ height: `${(d.covered / max) * 100}%`, opacity: 0.7 }} />}
                  </div>
                  <p className="text-[10px] font-semibold text-[#172033] mt-1">{d.covered}/{d.total}</p>
                  {d.uncovered > 0 && <p className="text-[9px] text-[#D93045]">{d.uncovered} gap</p>}
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-[#667085] mt-3">Green = covered, purple = scheduled, red = uncovered. Operational estimate, not clinical staffing advice.</p>
        </Card>

        {/* Recent applicants */}
        <Card title="Recent Applicants" action={<Link to="/facility/applications" className="text-sm font-semibold text-[#0288D1] flex items-center gap-1">All <ArrowRight className="w-4 h-4" /></Link>}>
          {apps.length === 0 ? (
            <EmptyState icon={UserCheck} title="No applicants yet" message="Post a shift to start receiving applications." />
          ) : (
            <div className="space-y-2">
              {apps.slice(0, 4).map((a) => (
                <div key={a.id} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F7F5FB]">
                  <div className="w-9 h-9 rounded-full bg-[#2E1A47]/10 flex items-center justify-center text-[#2E1A47] font-semibold text-xs">
                    {a.caregiver_name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-[#172033] truncate">{a.caregiver_name}</p>
                    <p className="text-xs text-[#667085]">{a.caregiver_profession || a.position} · {a.shift_date}</p>
                  </div>
                  <StatusBadge status={a.application_status} />
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Invoice summary */}
        <Card title="Invoice Summary" className="lg:col-span-3" action={<Link to="/facility/invoices" className="text-sm font-semibold text-[#0288D1] flex items-center gap-1">All invoices <ArrowRight className="w-4 h-4" /></Link>}>
          {invoices.length === 0 ? (
            <EmptyState icon={Receipt} title="No invoices yet" message="Invoices are generated after approved timesheets. Payment integration is not connected." />
          ) : (
            <div className="grid sm:grid-cols-3 gap-4">
              <div><p className="text-xs text-[#667085]">Outstanding</p><p className="text-xl font-bold text-[#172033]">${outstandingInv.reduce((s, i) => s + ((i.total || 0) - (i.amount_paid || 0)), 0).toFixed(0)}</p></div>
              <div><p className="text-xs text-[#667085]">Paid</p><p className="text-xl font-bold text-[#159447]">${invoices.reduce((s, i) => s + (i.amount_paid || 0), 0).toFixed(0)}</p></div>
              <div><p className="text-xs text-[#667085]">Past due</p><p className="text-xl font-bold text-[#D93045]">{invoices.filter((i) => i.status === 'past_due').length}</p></div>
            </div>
          )}
        </Card>
      </div>
    </Page>
  );
}