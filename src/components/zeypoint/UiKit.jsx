import React from 'react';
import { cn } from '@/lib/utils';

export function StatusBadge({ status, className }) {
  const map = {
    approved: 'bg-green-50 text-[#159447] border-green-200',
    completed: 'bg-green-50 text-[#159447] border-green-200',
    verified: 'bg-green-50 text-[#159447] border-green-200',
    paid: 'bg-green-50 text-[#159447] border-green-200',
    active: 'bg-green-50 text-[#159447] border-green-200',
    pending: 'bg-amber-50 text-[#29B6F6] border-amber-200',
    'under_review': 'bg-amber-50 text-[#29B6F6] border-amber-200',
    'expiring_soon': 'bg-amber-50 text-[#29B6F6] border-amber-200',
    rejected: 'bg-red-50 text-[#D93045] border-red-200',
    cancelled: 'bg-red-50 text-[#D93045] border-red-200',
    expired: 'bg-red-50 text-[#D93045] border-red-200',
    failed: 'bg-red-50 text-[#D93045] border-red-200',
    published: 'bg-purple-50 text-[#2E1A47] border-purple-200',
    applied: 'bg-purple-50 text-[#2E1A47] border-purple-200',
    assigned: 'bg-blue-50 text-blue-700 border-blue-200',
  };
  const label = (status || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  return (
    <span className={cn('inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border capitalize', map[status] || 'bg-gray-50 text-gray-600 border-gray-200', className)}>
      {label}
    </span>
  );
}

export function ShiftTypeChip({ type, className }) {
  const colors = {
    Day: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    Evening: 'bg-blue-50 text-[#0288D1] border-blue-200',
    Night: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    Weekend: 'bg-pink-50 text-pink-700 border-pink-200',
    Holiday: 'bg-red-50 text-[#D93045] border-red-200',
    'On-call': 'bg-gray-50 text-gray-700 border-gray-200',
  };
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-medium border', colors[type] || colors.Day, className)}>
      {type}
    </span>
  );
}

export function RatingStars({ rating = 0, size = 14 }) {
  const stars = [1, 2, 3, 4, 5];
  return (
    <div className="flex items-center gap-0.5">
      {stars.map(s => (
        <svg key={s} width={size} height={size} viewBox="0 0 24 24" fill={s <= Math.round(rating) ? '#29B6F6' : '#E6E8EF'}>
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
      <span className="ml-1 text-xs font-semibold text-[#667085]">{rating.toFixed(1)}</span>
    </div>
  );
}

export function SectionTitle({ children, action }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-base font-bold text-[#172033]">{children}</h2>
      {action}
    </div>
  );
}