import React from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import {
  LayoutDashboard, Users, UserPlus, Building2, CalendarClock, Wallet,
  MessageSquare, FileText, Star, BarChart3, LifeBuoy, Bell, Settings, Shield,
  ChevronDown, LogOut, ShieldCheck, AlertTriangle, BadgeCheck, Gift, Banknote, Sparkles, ShieldAlert, FlaskConical, FileCheck2
} from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

const NAV = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/admin' },
  { label: 'Summary Dashboard', icon: BarChart3, to: '/admin/summary' },
  { label: 'Caregivers', icon: Users, to: '/admin/caregivers' },
  { label: 'Onboarding', icon: UserPlus, to: '/admin/onboarding' },
  { label: 'Document Progress', icon: FileCheck2, to: '/admin/document-progress' },
  { label: 'Facilities', icon: Building2, to: '/admin/facilities' },
  { label: 'Shifts', icon: CalendarClock, to: '/admin/shifts' },
  { label: 'AI Command Center', icon: Sparkles, to: '/admin/ai-assistant' },
  { label: 'AI Match Engine', icon: Sparkles, to: '/admin/match-engine' },
  { label: 'Payments & Earnings', icon: Wallet, to: '/admin/payments' },
  { label: 'Payout Management', icon: Banknote, to: '/admin/payouts' },
  { label: 'Compliance Center', icon: ShieldCheck, to: '/admin-compliance' },
  { label: 'Credential Verification', icon: BadgeCheck, to: '/admin/verifications' },
  { label: 'Facility Compliance', icon: ShieldCheck, to: '/admin/compliance' },
  { label: 'Dispute Resolution', icon: AlertTriangle, to: '/admin-disputes' },
  { label: 'AI Fraud Detection', icon: ShieldAlert, to: '/admin/fraud' },
  { label: 'Functional Testing', icon: FlaskConical, to: '/admin/testing' },
  { label: 'Messages', icon: MessageSquare, to: '/admin/messages' },
  { label: 'Documents', icon: FileText, to: '/admin/documents' },
  { label: 'Reviews & Ratings', icon: Star, to: '/admin/reviews' },
  { label: 'Reports & Analytics', icon: BarChart3, to: '/admin/reports' },
  { label: 'Support Tickets', icon: LifeBuoy, to: '/admin/support' },
  { label: 'Notifications', icon: Bell, to: '/admin/notifications' },
  { label: 'Growth Center', icon: Gift, to: '/admin/growth' },
  { label: 'Agency Outreach', icon: Building2, to: '/admin/agency-outreach' },
  { label: 'System Settings', icon: Settings, to: '/admin/settings' },
  { label: 'Manage Admins', icon: Shield, to: '/admin/admins' },
];

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = React.useState(null);

  React.useEffect(() => {
    api.auth.me().then(setUser).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#0d1b4e] text-white shrink-0 sticky top-0 h-screen">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-white/10">
          <ZeypointLogo variant="compact" tone="light" size={34} to="/admin" />
          <div className="text-[10px] text-white/50 tracking-widest mt-2">ADMIN PORTAL</div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 zey-no-scrollbar">
          {NAV.map(item => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium mb-0.5 transition-colors ${
                  active ? 'bg-[#2563eb] text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User profile */}
        <div className="px-3 py-3 border-t border-white/10">
          <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-white/10 cursor-pointer" onClick={() => api.auth.logout('/')}>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#2563eb] to-[#0288D1] flex items-center justify-center text-sm font-bold">
              {user?.full_name?.[0] || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{user?.full_name || 'Admin User'}</p>
              <p className="text-[11px] text-white/50">Super Admin</p>
            </div>
            <LogOut className="w-4 h-4 text-white/50" />
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-[#0d1b4e] text-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ZeypointLogo variant="compact" tone="light" size={26} to="/admin" />
          <span className="font-extrabold text-xs text-white/70 tracking-widest">ADMIN</span>
        </div>
        <MobileNavMenu navigate={navigate} currentPath={location.pathname} />
      </div>

      {/* Main content */}
      <main className="flex-1 min-w-0 pt-14 lg:pt-0 overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
}

function MobileNavMenu({ navigate, currentPath }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="p-1.5 rounded-lg bg-white/10">
        <ChevronDown className="w-5 h-5" />
      </button>
      {open && (
        <div className="absolute right-0 top-10 w-56 bg-[#0d1b4e] rounded-xl shadow-2xl border border-white/10 py-2 max-h-[70vh] overflow-y-auto zey-no-scrollbar">
          {NAV.map(item => (
            <button
              key={item.to}
              onClick={() => { navigate(item.to); setOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-left ${
                currentPath === item.to ? 'bg-[#6366f1] text-white' : 'text-white/70'
              }`}
            >
              <item.icon className="w-4 h-4" /> {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}