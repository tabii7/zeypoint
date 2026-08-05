import React from 'react';
import { Link } from 'react-router-dom';
import { Monitor } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

// Shown on phones when a facility admin opens any facility-side route.
export default function DesktopOnlyNotice() {
  return (
    <div className="min-h-screen bg-[#F7F5FB] flex flex-col items-center justify-center px-6 text-center">
      <div className="mb-6"><ZeypointLogo variant="full" size={20} /></div>
      <div className="w-16 h-16 rounded-2xl bg-[#2E1A47]/10 flex items-center justify-center mb-5">
        <Monitor className="w-8 h-8 text-[#2E1A47]" />
      </div>
      <h1 className="text-2xl font-extrabold text-[#172033]">Facility tools are desktop-only</h1>
      <p className="mt-3 text-sm text-[#667085] max-w-xs leading-relaxed">
        Posting shifts, reviewing applicants, and managing schedules work best on a larger screen. Please open ZEYPOINT on a desktop or laptop to manage your facility.
      </p>
      <Link to="/app" className="mt-7 inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold">
        Go to caregiver app
      </Link>
    </div>
  );
}