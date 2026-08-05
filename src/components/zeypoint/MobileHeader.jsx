import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, Heart } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

export default function MobileHeader({ title, subtitle, rightAction, showBack = false, transparent = false }) {
  const navigate = useNavigate();
  return (
    <div className={`${transparent ? 'bg-transparent' : 'bg-[#0288D1]'} px-4 pt-3 pb-3`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {showBack && (
            <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>
          )}
          {!showBack && (
            <div className="flex items-center gap-1.5">
              <ZeypointLogo variant="mobile" tone="light" size={30} />
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          {rightAction}
        </div>
      </div>
      {(title || subtitle) && (
        <div className="mt-1">
          {title && <h1 className="text-xl font-bold text-white">{title}</h1>}
          {subtitle && <p className="text-sm text-white/80">{subtitle}</p>}
        </div>
      )}
    </div>
  );
}