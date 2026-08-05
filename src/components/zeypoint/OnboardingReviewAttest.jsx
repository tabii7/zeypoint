import React, { useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ShieldCheck, PenLine, Check } from 'lucide-react';

const NAVY = '#2E1A47';
const ORANGE = '#0288D1';

// Final onboarding step: background-check consent, skills self-attestation,
// and an electronic signature that must match the legal name. The application
// cannot be submitted until all three are complete.
export default function OnboardingReviewAttest({ value = {}, onChange, onReadyChange, legalName }) {
  const v = value || {};
  const set = (k, val) => onChange?.({ [k]: val });

  const consent = !!v.background_check_consent;
  const attested = !!v.skills_attested;
  const accepted = !!v.attestation_accepted;
  const sig = v.electronic_signature || '';
  const sigMatches = !!legalName && sig.trim().length > 0 && sig.trim().toLowerCase() === legalName.trim().toLowerCase();
  const ready = consent && attested && accepted && sigMatches;

  useEffect(() => { onReadyChange?.(ready); }, [ready, onReadyChange]);

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-xl bg-blue-50 p-3">
        <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" style={{ color: ORANGE }} />
        <p className="text-[11px] text-gray-600 leading-relaxed">
          Review each item below. Your application is sent to ZEYPOINT for review — you cannot work shifts until an administrator approves you.
        </p>
      </div>

      {/* Background check consent */}
      <button type="button" onClick={() => set('background_check_consent', !consent)}
        className={`w-full text-left rounded-2xl border-2 p-4 transition-colors ${consent ? 'border-[#0288D1] bg-blue-50' : 'border-gray-200 bg-white'}`}>
        <div className="flex items-start gap-3">
          <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${consent ? 'bg-[#0288D1]' : 'border-2 border-gray-300'}`}>
            {consent && <Check className="w-4 h-4 text-white" />}
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">Background check consent</p>
            <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">I authorize ZEYPOINT and its partners to conduct a background check, including criminal history and license verification, as a condition of working shifts.</p>
          </div>
        </div>
      </button>

      {/* Skills self-attestation */}
      <button type="button" onClick={() => set('skills_attested', !attested)}
        className={`w-full text-left rounded-2xl border-2 p-4 transition-colors ${attested ? 'border-[#0288D1] bg-blue-50' : 'border-gray-200 bg-white'}`}>
        <div className="flex items-start gap-3">
          <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${attested ? 'bg-[#0288D1]' : 'border-2 border-gray-300'}`}>
            {attested && <Check className="w-4 h-4 text-white" />}
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">Skills & competency attestation</p>
            <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">I attest that I hold the skills and competencies required for my profession and that the information I provided is true and accurate.</p>
          </div>
        </div>
      </button>

      {/* Electronic signature */}
      <div className="space-y-1.5">
        <Label htmlFor="sig" className="flex items-center gap-1.5"><PenLine className="w-3.5 h-3.5" /> Electronic signature</Label>
        <Input
          id="sig"
          value={sig}
          onChange={(e) => set('electronic_signature', e.target.value)}
          className="h-11"
          placeholder={`Type your full legal name: ${legalName || ''}`}
        />
        <p className="text-[11px] text-gray-400">Type your full legal name exactly to sign. {sig && !sigMatches && <span className="text-red-500 font-semibold">Name does not match.</span>}</p>
      </div>

      {/* Attestation acceptance */}
      <button type="button" onClick={() => set('attestation_accepted', !accepted)}
        className={`w-full text-left rounded-2xl border-2 p-4 transition-colors ${accepted ? 'border-[#0288D1] bg-blue-50' : 'border-gray-200 bg-white'}`}>
        <div className="flex items-start gap-3">
          <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${accepted ? 'bg-[#0288D1]' : 'border-2 border-gray-300'}`}>
            {accepted && <Check className="w-4 h-4 text-white" />}
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">I agree to the ZEYPOINT Professional Agreement</p>
            <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">I accept the Terms of Service, Privacy Policy, and Professional Agreement, and I understand my application is subject to administrator approval.</p>
          </div>
        </div>
      </button>
    </div>
  );
}