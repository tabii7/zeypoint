import React, { useState } from 'react';
import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { api } from '@/api/apiClient';
import {
  LayoutDashboard, LayoutGrid, CalendarDays, BellRing, CalendarPlus, ClipboardList,
  UserCheck, Users, Activity, Zap, History, Contact, Star, UsersRound, ShieldCheck,
  GraduationCap, Radio, ClipboardCheck, Receipt, DollarSign, MessageSquare, AlertOctagon,
  LifeBuoy, BarChart3, MapPin, Boxes, UserCog, CreditCard, Settings, LogOut, Menu,
  ChevronDown, ShieldAlert, Gift, Heart, Clock,
} from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
import { useIsMobile } from '@/hooks/use-mobile';
import DesktopOnlyNotice from '@/components/zeypoint/DesktopOnlyNotice';
import { FacilityProvider, useFacility } from '@/components/zeypoint/FacilityProvider';

const NAV = [
  {
    group: 'Overview', items: [
      { to: '/facility', label: 'Operations Dashboard', icon: LayoutDashboard, end: true },
      { to: '/facility/coverage', label: 'Coverage Board', icon: LayoutGrid },
      { to: '/facility/calendar', label: 'Staffing Calendar', icon: CalendarDays },
      { to: '/facility/alerts', label: 'Alerts & Tasks', icon: BellRing, badge: 'alerts' },
    ],
  },
  {
    group: 'Staffing', items: [
      { to: '/facility/post', label: 'Post a Shift', icon: CalendarPlus },
      { to: '/facility/shifts', label: 'Open Shifts', icon: ClipboardList },
      { to: '/facility/applications', label: 'Applicants', icon: UserCheck, badge: 'applicants' },
      { to: '/facility/assignments', label: 'Assigned Caregivers', icon: Users },
      { to: '/facility/active', label: 'Active Shifts', icon: Activity },
      { to: '/facility/replacement', label: 'Rapid Replacement', icon: Zap, badge: 'alerts' },
      { to: '/facility/history', label: 'Shift History', icon: History },
    ],
  },
  {
    group: 'Workforce', items: [
      { to: '/facility/directory', label: 'Caregiver Directory', icon: Contact },
      { to: '/facility/favorites', label: 'Favorite Caregivers', icon: Star },
      { to: '/facility/float-pool', label: 'Internal Float Pool', icon: UsersRound },
      { to: '/facility/continuity', label: 'Care Continuity Circles', icon: Heart },
      { to: '/facility/credits', label: 'Facility Credits', icon: Gift },
      { to: '/facility/refer', label: 'Refer a Facility', icon: Gift },
      { to: '/facility/credentials', label: 'Credentials & Compliance', icon: ShieldCheck },
      { to: '/facility/orientation', label: 'Facility Orientation', icon: GraduationCap },
    ],
  },
  {
    group: 'Time & Money', items: [
      { to: '/facility/attendance', label: 'Live Attendance', icon: Radio },
      { to: '/facility/timesheets', label: 'Timesheet Approval', icon: ClipboardCheck, badge: 'timesheets' },
      { to: '/facility/invoices', label: 'Invoices & Payments', icon: Receipt },
      { to: '/facility/costs', label: 'Staffing Costs', icon: DollarSign },
    ],
  },
  {
    group: 'Communication', items: [
      { to: '/facility/messages', label: 'Messages', icon: MessageSquare, badge: 'messages' },
      { to: '/facility/incidents', label: 'Incidents & Disputes', icon: AlertOctagon },
      { to: '/facility/support', label: 'Support', icon: LifeBuoy },
    ],
  },
  {
    group: 'Management', items: [
      { to: '/facility/reports', label: 'Reports & Analytics', icon: BarChart3 },
      { to: '/facility/locations', label: 'Facility Locations', icon: MapPin },
      { to: '/facility/units', label: 'Units & Departments', icon: Boxes },
      { to: '/facility/team', label: 'Facility Team & Roles', icon: UserCog },
      { to: '/facility/billing-setup', label: 'Billing Setup', icon: CreditCard },
      { to: '/facility/settings', label: 'Settings', icon: Settings },
    ],
  },
];

function NavItems({ onNavigate, badges, collapsed, toggleGroup }) {
  return (
    <nav className="flex-1 px-3 py-4 overflow-y-auto zey-no-scrollbar">
      {NAV.map((section) => {
        const open = !collapsed.has(section.group);
        return (
          <div key={section.group} className="mb-3">
            <button
              onClick={() => toggleGroup(section.group)}
              className="flex items-center justify-between w-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white/40 hover:text-white/70"
            >
              {section.group}
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? '' : '-rotate-90'}`} />
            </button>
            {open && (
              <div className="mt-1 space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const count = item.badge ? badges[item.badge] || 0 : 0;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                          isActive ? 'bg-[#0288D1] text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'
                        }`
                      }
                    >
                      <Icon className="w-[18px] h-[18px] shrink-0" />
                      <span className="flex-1 truncate">{item.label}</span>
                      {count > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-white text-[#2E1A47] text-[10px] font-bold flex items-center justify-center">
                          {count > 99 ? '99+' : count}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function SidebarFooter() {
  const navigate = useNavigate();
  const signOut = async () => {
    try { await api.auth.logout('/login'); } catch { window.location.href = '/login'; }
  };
  return (
    <div className="p-4 border-t border-white/10">
      <button onClick={signOut} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/60 hover:text-white w-full hover:bg-white/5">
        <LogOut className="w-5 h-5" /> Sign Out
      </button>
    </div>
  );
}

function FacilityShell() {
  const { badges, facility, loading } = useFacility();
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => new Set());

  const toggleGroup = (g) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(g)) next.delete(g);
      else next.add(g);
      return next;
    });

  if (isMobile) return <DesktopOnlyNotice />;
  return (
    <div className="min-h-screen bg-[#F7F5FB] flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 flex-col fixed inset-y-0 bg-[#2E1A47] text-white z-30">
        <div className="h-16 flex items-center px-6 border-b border-white/10">
          <Link to="/facility"><ZeypointLogo variant="compact" tone="light" size={30} /></Link>
        </div>
        <NavItems badges={badges} collapsed={collapsed} toggleGroup={toggleGroup} />
        <SidebarFooter />
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-40 h-14 bg-[#2E1A47] flex items-center justify-between px-4">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button className="p-2 -ml-2 text-white" aria-label="Open menu">
              <Menu className="w-6 h-6" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 bg-[#2E1A47] text-white p-0 border-0">
            <div className="h-16 flex items-center px-6 border-b border-white/10">
              <Link to="/facility" onClick={() => setOpen(false)}><ZeypointLogo variant="compact" tone="light" size={30} /></Link>
            </div>
            <NavItems onNavigate={() => setOpen(false)} badges={badges} collapsed={collapsed} toggleGroup={toggleGroup} />
            <SidebarFooter />
          </SheetContent>
        </Sheet>
        <Link to="/facility"><ZeypointLogo variant="compact" tone="light" size={26} /></Link>
        <Link to="/facility/post" className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0288D1] rounded-lg">Post Shift</Link>
      </div>

      {/* Main */}
      <main className="flex-1 lg:ml-64 pt-14 lg:pt-0 min-h-screen">
        {loading ? (
          <div className="flex items-center justify-center py-24 text-[#667085]">
            <div className="w-8 h-8 border-4 border-[#E6E8EF] border-t-[#2E1A47] rounded-full animate-spin mr-3" />
            Loading your facility…
          </div>
        ) : !facility ? (
          <div className="p-6 max-w-2xl mx-auto">
            <div className="text-center py-20">
              <div className="w-16 h-16 rounded-full bg-[#2E1A47]/10 flex items-center justify-center mx-auto mb-4">
                <ShieldAlert className="w-7 h-7 text-[#2E1A47]" />
              </div>
              <p className="font-semibold text-[#172033] text-lg">No facility profile yet</p>
              <p className="text-sm text-[#667085] mt-1 mb-5">
                Complete your facility setup to start posting shifts and receiving applications.
              </p>
              <Link to="/facility/setup" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold">
                Set up facility profile
              </Link>
            </div>
          </div>
        ) : facility && facility.status !== 'active' ? (
          <PendingApproval facility={facility} />
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
}

function PendingApproval({ facility }) {
  const status = facility.status || 'pending';
  const reason = facility.rejection_reason;
  const isReview = status === 'under_review';
  const isSuspended = status === 'suspended';
  const needsAction = status === 'pending' && reason;
  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="text-center py-16">
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${isSuspended ? 'bg-red-50' : isReview ? 'bg-amber-50' : 'bg-[#2E1A47]/10'}`}>
          {isSuspended ? <ShieldAlert className="w-7 h-7 text-red-500" /> : isReview ? <Clock className="w-7 h-7 text-amber-500" /> : <ShieldCheck className="w-7 h-7 text-[#2E1A47]" />}
        </div>
        <p className="font-semibold text-[#172033] text-lg">
          {isSuspended ? 'Facility access suspended' : isReview ? 'Application under review' : needsAction ? 'Action needed' : 'Complete your facility setup'}
        </p>
        <p className="text-sm text-[#667085] mt-2 max-w-md mx-auto">
          {isSuspended
            ? 'Your facility access has been suspended. Please contact ZEYPOINT support to restore access.'
            : isReview
            ? 'Thanks — your facility application and documents are under review. We\u2019ll activate your dashboard once approved.'
            : needsAction
            ? `Your submission needs updates before approval.${reason ? ` Reviewer note: "${reason}"` : ''}`
            : 'Finish your facility profile and upload your business documents to submit for approval.'}
        </p>
        {(needsAction || (!isReview && !isSuspended)) && (
          <Link to="/facility/setup" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold mt-5">
            {needsAction ? 'Update & resubmit' : 'Set up facility profile'}
          </Link>
        )}
      </div>
    </div>
  );
}

export default function FacilityLayout() {
  return (
    <FacilityProvider>
      <FacilityShell />
    </FacilityProvider>
  );
}