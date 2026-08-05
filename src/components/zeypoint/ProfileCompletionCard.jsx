import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';

const FIELDS = [
  { key: 'profession', label: 'Profession', href: '/app/profile/personal-info' },
  { key: 'phone', label: 'Phone', href: '/app/profile/personal-info' },
  { key: 'profile_photo', label: 'Profile photo', href: '/app/profile/personal-info' },
  { key: 'address', label: 'Home address', href: '/app/profile/personal-info' },
  { key: 'biography', label: 'Bio', href: '/app/profile/personal-info' },
  { key: 'years_experience', label: 'Experience', href: '/app/profile/personal-info' },
  { key: 'specialties', label: 'Specialties', href: '/app/profile/personal-info' },
  { key: 'transportation', label: 'Transportation', href: '/app/profile/personal-info' },
];

// Profile completion meter with quick-fill shortcuts.
export default function ProfileCompletionCard({ profile }) {
  const filled = FIELDS.filter(f => {
    const v = profile?.[f.key];
    return Array.isArray(v) ? v.length > 0 : v != null && v !== '';
  });
  const pct = Math.round((filled.length / FIELDS.length) * 100);
  const missing = FIELDS.filter(f => !filled.includes(f));
  const verified = profile?.verification_status === 'verified';
  const R = 26, C = 2 * Math.PI * R;
  const dash = (pct / 100) * C;

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-4 mb-4 shadow-sm">
      <div className="flex items-center gap-4">
        <div className="relative w-16 h-16 shrink-0">
          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
            <circle cx="32" cy="32" r={R} fill="none" stroke="#E6E8EF" strokeWidth="6" />
            <circle cx="32" cy="32" r={R} fill="none" stroke="#0288D1" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${dash} ${C}`} />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-extrabold text-[#172033]">{pct}%</span>
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-sm text-gray-900">Complete your profile</p>
          <p className="text-xs text-gray-500 mt-0.5">{filled.length}/{FIELDS.length} steps · unlock better shifts</p>
          {verified ? (
            <span className="inline-flex items-center gap-1 mt-2 text-[10px] font-bold text-[#159447] bg-green-50 px-2 py-1 rounded-full"><CheckCircle2 className="w-3 h-3" /> Verified</span>
          ) : missing.length > 0 ? (
            <Link to={missing[0].href} className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#0288D1]">Finish step: {missing[0].label} →</Link>
          ) : (
            <span className="inline-flex items-center gap-1 mt-2 text-[10px] font-bold text-[#0288D1] bg-blue-50 px-2 py-1 rounded-full">Ready for verification</span>
          )}
        </div>
      </div>
      {missing.length > 0 && !verified && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {missing.slice(0, 4).map(m => (
            <Link key={m.key} to={m.href} className="inline-flex items-center gap-1 text-[10px] font-semibold text-gray-600 bg-gray-100 px-2 py-1 rounded-full">
              <AlertCircle className="w-3 h-3 text-amber-500" /> {m.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}