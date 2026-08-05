import React, { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
import { Loader2, ShieldCheck, ChevronRight, Check } from 'lucide-react';
import { docsByGroup, hasAllRequiredDocs } from '@/lib/credentialing';

const NAVY = '#2E1A47';
const ORANGE = '#0288D1';

// Hard gate for shift-access pages. Blocks until the caregiver has a profile,
// every required document group is uploaded, and admin has verified them.
export default function CredentialGate({ children }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [docs, setDocs] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const authed = await api.auth.isAuthenticated();
        if (!authed) { setLoading(false); return; }
        const me = await api.auth.me();
        setUser(me);
        if (me?.id) {
          try {
            const p = await api.entities.CaregiverProfile.filter({ user_id: me.id });
            if (p && p.length) setProfile(p[0]);
          } catch {}
          try {
            const d = await api.entities.CaregiverDocument.filter({ user_id: me.id }, '-created_date', 50);
            setDocs(d || []);
          } catch {}
        }
      } catch {}
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="w-7 h-7 animate-spin text-[#0288D1]" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (!profile) return <Navigate to="/onboarding" replace />;

  const groups = docsByGroup(docs);
  const docsComplete = hasAllRequiredDocs(docs);
  const verified = profile.verification_status === 'verified';

  if (docsComplete && verified) return children;

  return (
    <div className="min-h-screen bg-[#FFF9F2] flex items-center justify-center p-5">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-7">
        <div className="flex justify-center mb-5"><ZeypointLogo variant="full" to="/" size={18} /></div>
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 bg-amber-50">
          <ShieldCheck className="w-8 h-8 text-amber-500" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-center" style={{ color: NAVY }}>
          {docsComplete ? 'Documents under review' : 'Finish credentialing to unlock shifts'}
        </h1>
        <p className="text-sm text-gray-500 mt-2 leading-relaxed text-center">
          {docsComplete
            ? "Thanks for uploading everything! Our team is reviewing your documents. Shifts unlock automatically once you're approved."
            : "Shifts stay hidden until you're a verified member. Upload all required documents and wait for admin approval."}
        </p>

        <div className="mt-5 space-y-2.5">
          <StepRow done={!!profile.first_name} label="Complete your profile" to="/onboarding" />
          {groups.map((g) => (
            <StepRow key={g.key} done={g.uploaded} label={g.label} to="/app/profile/documents" />
          ))}
          <StepRow done={verified} label="Admin approval" to="/app/profile/documents" muted />
        </div>

        <div className="mt-4 rounded-xl p-3 text-[12px] text-gray-500" style={{ backgroundColor: `${ORANGE}0D` }}>
          Once your documents are reviewed and approved by our team, the shift board unlocks automatically — you'll get an update in the app.
        </div>

        {!docsComplete && (
          <button onClick={() => navigate('/app/profile/documents')} className="mt-4 w-full h-12 rounded-xl font-bold text-white flex items-center justify-center gap-2" style={{ backgroundColor: ORANGE }}>
            Upload documents
          </button>
        )}
        <button onClick={() => navigate('/app')} className="mt-3 w-full h-12 rounded-xl font-bold text-white flex items-center justify-center gap-2" style={{ backgroundColor: NAVY }}>
          Go to my dashboard
        </button>
      </div>
    </div>
  );
}

function StepRow({ done, label, to, muted }) {
  return (
    <Link to={to} className="flex items-center justify-between rounded-xl border border-gray-200 px-4 py-3 text-sm bg-white">
      <span className="flex items-center gap-2.5 text-gray-700">
        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${done ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
          {done ? <Check className="w-3 h-3" /> : '!'}
        </span>
        {label}
      </span>
      {!muted && <ChevronRight className="w-4 h-4 text-gray-400" />}
    </Link>
  );
}