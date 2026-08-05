import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Lock, Smartphone, Eye, Bell, ChevronRight, Check } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

export default function PrivacySecurity() {
  const navigate = useNavigate();
  const [twoFA, setTwoFA] = useState(true);
  const [biometric, setBiometric] = useState(false);
  const [dataSharing, setDataSharing] = useState(true);
  const [analytics, setAnalytics] = useState(false);

  return (
    <div className="bg-white min-h-screen pb-24">
      <div className="bg-[#0288D1] px-4 pt-4 pb-4">
        <div className="flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <ZeypointLogo to="/app" size={26} />
          <div className="w-9" />
        </div>
      </div>

      <div className="px-4 pt-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Privacy & Security</h1>
        <p className="text-sm text-gray-500 mb-4">Manage your privacy and security settings.</p>

        {/* Security status banner */}
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 mb-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
            <Shield className="w-5 h-5 text-[#159447]" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-[#159447]">Your account is protected</p>
            <p className="text-xs text-gray-500">Security score: 85/100</p>
          </div>
        </div>

        {/* Security section */}
        <h3 className="font-bold text-gray-900 mb-2">Security</h3>
        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm mb-4">
          <ToggleRow icon={<Smartphone className="w-4 h-4 text-[#2E1A47]" />} title="Two-Factor Authentication" sub="Add an extra layer of security" value={twoFA} onChange={setTwoFA} />
          <ToggleRow icon={<Lock className="w-4 h-4 text-[#2E1A47]" />} title="Biometric Login" sub="Use fingerprint or face ID" value={biometric} onChange={setBiometric} />
          <ActionRow icon={<Shield className="w-4 h-4 text-[#2E1A47]" />} title="Change Password" sub="Last changed 3 months ago" />
          <ActionRow icon={<Smartphone className="w-4 h-4 text-[#2E1A47]" />} title="Active Sessions" sub="2 devices connected" />
        </div>

        {/* Privacy section */}
        <h3 className="font-bold text-gray-900 mb-2">Privacy</h3>
        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm mb-4">
          <ToggleRow icon={<Eye className="w-4 h-4 text-[#2E1A47]" />} title="Profile Visibility" sub="Show profile to facilities" value={dataSharing} onChange={setDataSharing} />
          <ToggleRow icon={<Eye className="w-4 h-4 text-[#2E1A47]" />} title="Analytics Sharing" sub="Share usage data to improve app" value={analytics} onChange={setAnalytics} />
          <ActionRow icon={<Eye className="w-4 h-4 text-[#2E1A47]" />} title="Data Export" sub="Download your data" />
          <ActionRow icon={<Lock className="w-4 h-4 text-[#2E1A47]" />} title="Delete Account" sub="Permanently delete your account" danger />
        </div>

        {/* Data protection info */}
        <div className="bg-purple-50 rounded-2xl p-4 flex items-start gap-3">
          <Lock className="w-5 h-5 text-[#2E1A47] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-[#2E1A47]">Your Data is Protected</p>
            <p className="text-xs text-gray-500 mt-0.5">All personal and medical information is encrypted with bank-level security and HIPAA-compliant protocols.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({ icon, title, sub, value, onChange }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-100 last:border-0">
      <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">{icon}</div>
      <div className="flex-1">
        <p className="text-sm font-semibold text-gray-900">{title}</p>
        <p className="text-xs text-gray-400">{sub}</p>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`w-12 h-7 rounded-full relative transition-colors ${value ? 'bg-[#2E1A47]' : 'bg-gray-200'}`}
      >
        <span className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${value ? 'translate-x-6' : 'translate-x-1'}`} />
      </button>
    </div>
  );
}

function ActionRow({ icon, title, sub, danger }) {
  return (
    <button className="w-full flex items-center gap-3 px-4 py-3.5 border-b border-gray-100 last:border-0 text-left">
      <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">{icon}</div>
      <div className="flex-1">
        <p className={`text-sm font-semibold ${danger ? 'text-[#D93045]' : 'text-gray-900'}`}>{title}</p>
        <p className="text-xs text-gray-400">{sub}</p>
      </div>
      <ChevronRight className="w-4 h-4 text-gray-300" />
    </button>
  );
}