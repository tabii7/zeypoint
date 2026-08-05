import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, ClipboardList, ListChecks, PlayCircle, Bug,
  RefreshCw, Rocket, FileBarChart, Settings,
} from 'lucide-react';

const ITEMS = [
  { to: '/admin/testing', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/admin/testing/plans', label: 'Test Plans', icon: ClipboardList },
  { to: '/admin/testing/cases', label: 'Test Cases', icon: ListChecks },
  { to: '/admin/testing/execution', label: 'Execution', icon: PlayCircle },
  { to: '/admin/testing/defects', label: 'Defects', icon: Bug },
  { to: '/admin/testing/retesting', label: 'Retesting', icon: RefreshCw },
  { to: '/admin/testing/release', label: 'Release', icon: Rocket },
  { to: '/admin/testing/reports', label: 'Reports', icon: FileBarChart },
  { to: '/admin/testing/settings', label: 'Settings', icon: Settings },
];

export default function TestingNav() {
  const { pathname } = useLocation();
  return (
    <div className="bg-white border-b border-gray-200">
      <div className="flex gap-1 px-4 overflow-x-auto zey-no-scrollbar">
        {ITEMS.map(it => {
          const active = it.exact ? pathname === it.to : pathname.startsWith(it.to);
          return (
            <Link
              key={it.to}
              to={it.to}
              className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                active ? 'border-[#6366f1] text-[#6366f1]' : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              <it.icon className="w-3.5 h-3.5" /> {it.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}