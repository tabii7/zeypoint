import React from 'react';
import { Loader2, Inbox } from 'lucide-react';

export const inputClass =
  'w-full px-3 py-2.5 rounded-xl border border-[#E6E8EF] bg-white text-sm text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#2E1A47]/20';

export function Page({ children, max = 'max-w-5xl' }) {
  return <div className={`p-4 sm:p-6 lg:p-8 ${max} mx-auto`}>{children}</div>;
}

export function PageHeader({ title, subtitle, actions, logoUrl }) {
  return (
    <div className="flex items-start justify-between gap-3 mb-6 flex-wrap">
      <div className="flex items-center gap-3">
        {logoUrl && (
          <div className="w-12 h-12 rounded-2xl border border-[#E6E8EF] bg-white flex items-center justify-center overflow-hidden shrink-0">
            <img src={logoUrl} alt={typeof title === 'string' ? title : 'logo'} className="w-full h-full object-cover" />
          </div>
        )}
        <div>
          <h1 className="text-2xl font-extrabold text-[#172033]">{title}</h1>
          {subtitle && <p className="text-sm text-[#667085] mt-1">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex gap-2 flex-wrap items-center">{actions}</div>}
    </div>
  );
}

export function Card({ className = '', children, title, action }) {
  return (
    <div className={`bg-white rounded-2xl border border-[#E6E8EF] p-5 ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between mb-4">
          {title && <h2 className="font-bold text-[#172033]">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

const STAT_COLORS = {
  purple: 'bg-[#2E1A47]/10 text-[#2E1A47]',
  orange: 'bg-[#0288D1]/10 text-[#0288D1]',
  green: 'bg-[#159447]/10 text-[#159447]',
  red: 'bg-red-50 text-[#D93045]',
  blue: 'bg-blue-50 text-blue-700',
  gray: 'bg-[#F7F5FB] text-[#667085]',
};

export function StatCard({ icon: Icon, label, value, color = 'purple' }) {
  return (
    <div className="bg-white rounded-2xl border border-[#E6E8EF] p-4">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${STAT_COLORS[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-2xl font-extrabold text-[#172033]">{value}</p>
      <p className="text-xs text-[#667085]">{label}</p>
    </div>
  );
}

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center py-16 text-[#667085]">
      <Loader2 className="w-5 h-5 animate-spin mr-2" /> {label}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, message, action }) {
  return (
    <div className="text-center py-16">
      <div className="w-16 h-16 rounded-full bg-[#F7F5FB] flex items-center justify-center mx-auto mb-4">
        <Icon className="w-7 h-7 text-[#2E1A47]" />
      </div>
      <p className="font-semibold text-[#172033]">{title}</p>
      <p className="text-sm text-[#667085] mt-1 mb-4 max-w-sm mx-auto">{message}</p>
      {action}
    </div>
  );
}

const STATUS_STYLES = {
  draft: 'bg-gray-100 text-gray-600',
  pending_approval: 'bg-amber-100 text-amber-700',
  published: 'bg-purple-100 text-[#2E1A47]',
  accepting_applications: 'bg-purple-100 text-[#2E1A47]',
  partially_filled: 'bg-blue-100 text-[#0288D1]',
  filled: 'bg-green-100 text-[#159447]',
  assigned: 'bg-green-100 text-[#159447]',
  confirmed: 'bg-green-100 text-[#159447]',
  on_the_way: 'bg-blue-100 text-blue-700',
  checked_in: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-blue-100 text-blue-700',
  checked_out: 'bg-indigo-100 text-indigo-700',
  completed: 'bg-green-100 text-[#159447]',
  timesheet_submitted: 'bg-amber-100 text-amber-700',
  timesheet_approved: 'bg-green-100 text-[#159447]',
  disputed: 'bg-red-100 text-[#D93045]',
  paid: 'bg-green-100 text-[#159447]',
  at_risk: 'bg-red-100 text-[#D93045]',
  replacement_requested: 'bg-blue-100 text-[#0288D1]',
  no_show: 'bg-red-100 text-[#D93045]',
  cancelled: 'bg-gray-100 text-gray-500',
  applied: 'bg-amber-100 text-amber-700',
  shortlisted: 'bg-blue-100 text-blue-700',
  declined: 'bg-red-100 text-[#D93045]',
  withdrawn: 'bg-gray-100 text-gray-500',
  issued: 'bg-blue-100 text-blue-700',
  partially_paid: 'bg-amber-100 text-amber-700',
  past_due: 'bg-red-100 text-[#D93045]',
  voided: 'bg-gray-100 text-gray-500',
  open: 'bg-blue-100 text-[#0288D1]',
};

export function StatusBadge({ status }) {
  const cls = STATUS_STYLES[status] || 'bg-gray-100 text-gray-600';
  const label = (status || '').replace(/_/g, ' ');
  return (
    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap capitalize ${cls}`}>
      {label}
    </span>
  );
}