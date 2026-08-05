import React from 'react';
import { Link } from 'react-router-dom';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
import { ShieldCheck, CalendarClock, Wallet } from 'lucide-react';

// Mobile caregiver entry gate — shown to unauthenticated users on every public
// route. Premium mobile-first layout: gradient hero, value props, and
// LOG IN / SIGN UP actions. Shifts are never exposed here.
const ROYAL = '#0056D2';
const ROYAL_DARK = '#0040A8';
const INK = '#1A1F36';

const VALUE_PROPS = [
  { icon: CalendarClock, title: 'Flexible shifts', desc: 'Choose when and where you work.' },
  { icon: Wallet, title: 'Fast payouts', desc: 'Track earnings and get paid reliably.' },
  { icon: ShieldCheck, title: 'Verified & safe', desc: 'Credentials checked, facilities reviewed.' },
];

export default function MobileCaregiverEntry() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Gradient hero */}
      <div className="relative overflow-hidden rounded-b-[2rem] px-6 pt-9 pb-10 text-white" style={{ background: `linear-gradient(150deg, ${ROYAL_DARK} 0%, ${ROYAL} 55%, #4FC3F7 130%)` }}>
        <div className="absolute -top-16 -right-12 w-48 h-48 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-20 -left-10 w-44 h-44 rounded-full bg-white/10 blur-2xl" />

        <div className="relative flex flex-col items-center">
          <ZeypointLogo variant="full" to="/" size={26} />
          <div className="flex items-center gap-3 mt-3 w-full max-w-[260px]">
            <div className="h-px flex-1 bg-white/30" />
            <span className="text-[8.5px] font-bold tracking-[0.2em] text-white/85 whitespace-nowrap">EVERY POINT. EVERY POSSIBILITY.</span>
            <div className="h-px flex-1 bg-white/30" />
          </div>
        </div>

        <div className="relative mt-7 text-center">
          <h1 className="text-[27px] font-extrabold leading-[1.12] tracking-tight">Care. Connect.<br />Change Lives.</h1>
          <p className="mt-2.5 text-[13.5px] text-white/85 max-w-[280px] mx-auto leading-relaxed">Find meaningful shifts. Make a difference every day.</p>
        </div>
      </div>

      {/* Brand card */}
      <div className="px-6 -mt-6 relative z-10">
        <div className="w-full max-w-[340px] mx-auto aspect-[4/3] rounded-2xl overflow-hidden shadow-lg ring-1 ring-black/5 bg-gradient-to-br from-[#E8F2FF] to-[#D6E8FF] flex items-center justify-center">
          <div className="text-center px-6">
            <p className="text-2xl font-extrabold tracking-tight" style={{ color: INK }}>ZEYPOINT</p>
            <p className="mt-2 text-[10px] font-bold tracking-[0.18em] text-gray-500">EVERY POINT. EVERY POSSIBILITY.</p>
          </div>
        </div>
      </div>

      {/* Value props */}
      <div className="px-6 mt-7 w-full max-w-[340px] mx-auto space-y-3">
        {VALUE_PROPS.map((v) => {
          const Icon = v.icon;
          return (
            <div key={v.title} className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: '#EAF2FF' }}>
                <Icon className="w-5 h-5" style={{ color: ROYAL }} />
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-bold leading-tight" style={{ color: INK }}>{v.title}</p>
                <p className="text-[12px] text-gray-500 leading-snug">{v.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Actions */}
      <div className="px-6 mt-8 w-full max-w-[340px] mx-auto space-y-3">
        <Link
          to="/login?mode=login"
          className="w-full h-12 rounded-xl font-bold text-white text-sm flex items-center justify-center shadow-md active:scale-[0.99] transition-transform"
          style={{ backgroundColor: ROYAL }}
        >
          LOG IN
        </Link>
        <Link
          to="/login?mode=signup"
          className="w-full h-12 rounded-xl font-bold text-sm flex items-center justify-center bg-white border-2 active:scale-[0.99] transition-transform"
          style={{ color: ROYAL, borderColor: ROYAL }}
        >
          SIGN UP
        </Link>
      </div>

      {/* Continue as guest */}
      <Link to="/find-care" className="mt-5 mb-8 text-[13px] font-semibold text-center" style={{ color: ROYAL }}>
        Continue as Guest
      </Link>

      {/* Trust footer */}
      <div className="mt-auto px-6 pb-7 pt-2 text-center">
        <p className="text-[10.5px] text-gray-400 leading-relaxed">
          By continuing you agree to ZEYPOINT's Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  );
}