import React from 'react';
import { Link } from 'react-router-dom';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

export default function WelcomeCard() {
  return (
    <section className="px-4 py-10 sm:py-14">
      <div className="max-w-md mx-auto bg-white rounded-3xl border border-[#E6E8EF] zey-shadow-card overflow-hidden">
        {/* Logo + tagline */}
        <div className="flex flex-col items-center pt-8 pb-5 px-6">
          <ZeypointLogo variant="full" to="/" size={26} />
        </div>

        {/* Hero text */}
        <div className="px-6 text-center">
          <h2 className="text-2xl font-extrabold text-[#1F2937] leading-tight">
            Care. Connect. <span className="text-[#0056D2]">Change Lives.</span>
          </h2>
        </div>

        {/* Actions */}
        <div className="px-6 pt-7 pb-5 space-y-3">
          <Link
            to="/login"
            className="w-full inline-flex items-center justify-center px-5 py-3 bg-[#0056D2] hover:bg-[#0047B0] text-white text-sm font-bold uppercase tracking-wide rounded-full transition-colors"
          >
            Log In
          </Link>
          <Link
            to="/login"
            className="w-full inline-flex items-center justify-center px-5 py-3 bg-white border border-[#0056D2] text-[#0056D2] text-sm font-bold uppercase tracking-wide rounded-full hover:bg-[#EFF6FF] transition-colors"
          >
            Sign Up
          </Link>
          <div className="pt-1 text-center">
            <Link to="/browse-shifts" className="text-sm font-medium text-[#0056D2] hover:underline">
              Continue as Guest
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}