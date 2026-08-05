import React, { useState, useEffect } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import FindShifts from './caregiver/FindShifts';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
import { Loader2, UserPlus, ShieldCheck, ChevronRight, LockKeyhole } from 'lucide-react';

const NAVY = '#2E1A47';
const ORANGE = '#0288D1';

export default function BrowseShifts() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const authed = await api.auth.isAuthenticated();
        if (!authed) { setLoading(false); return; }
        const me = await api.auth.me();
        setUser(me);
        if (me?.id) {
          try {
            const profiles = await api.entities.CaregiverProfile.filter({ user_id: me.id });
            if (profiles && profiles.length) setProfile(profiles[0]);
          } catch {}
        }
      } catch {}
      setLoading(false);
    })();
  }, []);

  const verified = profile && profile.verification_status === 'verified';

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF9F2]">
        <Loader2 className="w-7 h-7 animate-spin text-[#0288D1]" />
      </div>
    );
  }

  // Not signed up → redirect to login (mobile gate enforces the same)
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Signed up but not yet credentialed/verified → credentialing wall
  if (!verified) {
    const steps = [
      { label: 'Complete your profile', to: '/onboarding', done: !!(profile && profile.first_name) },
      { label: 'Upload license & certifications', to: '/app/profile/documents', done: false },
      { label: 'Upload photo ID', to: '/app/profile/documents', done: false },
    ];
    return (
      <div className="min-h-screen bg-[#FFF9F2] flex items-center justify-center p-5">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-7">
          <div className="flex justify-center mb-5"><ZeypointLogo variant="full" to="/" size={18} /></div>
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 bg-amber-50">
            <ShieldCheck className="w-8 h-8 text-amber-500" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-center" style={{ color: NAVY }}>Finish credentialing to unlock shifts</h1>
          <p className="text-sm text-gray-500 mt-2 leading-relaxed text-center">
            Welcome! Shifts stay hidden until you're a verified member. Complete these steps and wait for admin approval:
          </p>
          <div className="mt-5 space-y-2.5">
            {steps.map((s) => (
              <Link key={s.label} to={s.to} className="flex items-center justify-between rounded-xl border border-gray-200 px-4 py-3 text-sm bg-white">
                <span className="flex items-center gap-2.5 text-gray-700">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${s.done ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>{s.done ? '✓' : '!'}</span>
                  {s.label}
                </span>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </Link>
            ))}
          </div>
          <div className="mt-4 rounded-xl p-3 text-[12px] text-gray-500" style={{ backgroundColor: `${ORANGE}0D` }}>
            Once your documents are reviewed and approved by our team, the shift board unlocks automatically — you'll get an update in the app.
          </div>
          <button onClick={() => navigate('/app')} className="mt-4 w-full h-12 rounded-xl font-bold text-white flex items-center justify-center gap-2" style={{ backgroundColor: NAVY }}>
            Go to my dashboard
          </button>
        </div>
      </div>
    );
  }

  // Verified caregiver → show the shift board
  return (
    <div className="min-h-screen bg-[#FFF9F2]">
      <div className="max-w-md mx-auto bg-white min-h-screen shadow-xl">
        <FindShifts />
      </div>
    </div>
  );
}