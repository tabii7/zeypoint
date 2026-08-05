import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Briefcase, Home, MessageCircle, User } from 'lucide-react';

const tabs = [
  { to: '/app/shifts', icon: Search, label: 'Find Shifts' },
  { to: '/app/my-shifts', icon: Briefcase, label: 'My Shifts' },
  { to: '/app', icon: Home, label: 'Home', exact: true },
  { to: '/app/messages', icon: MessageCircle, label: 'Messages', badge: 3 },
  { to: '/app/profile', icon: User, label: 'Profile' },
];

export default function BottomNav() {
  const { pathname } = useLocation();

  function isActive(tab) {
    if (tab.exact) return pathname === tab.to;
    return pathname.startsWith(tab.to);
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 max-w-md mx-auto">
      <div className="flex items-stretch">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const active = isActive(tab);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className="flex-1 flex flex-col items-center justify-center py-2.5 gap-0.5 relative"
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${active ? 'text-[#0288D1]' : 'text-gray-400'}`} />
                {tab.badge && !active && (
                  <span className="absolute -top-1 -right-1.5 w-4 h-4 bg-[#0288D1] rounded-full text-white text-[9px] font-bold flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className={`text-[10px] font-semibold ${active ? 'text-[#0288D1]' : 'text-gray-400'}`}>{tab.label}</span>
              {active && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-[#0288D1] rounded-full" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}