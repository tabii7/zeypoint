import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { Bell, Settings, ChevronRight, LogOut, Edit, Camera, Loader2 } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
import SyncToCalendarButton from '@/components/zeypoint/SyncToCalendarButton';
import VerifiedBadge from '@/components/zeypoint/VerifiedBadge';
import CaregiverEarningsStrip from '@/components/zeypoint/CaregiverEarningsStrip';

export default function Profile() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [timesheets, setTimesheets] = useState([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.auth.me().then(setUser).catch(() => {});
    api.entities.Timesheet.filter({}, '-shift_date', 50)
      .then(ts => setTimesheets(ts || []))
      .catch(() => {});
    api.auth.me().then(me => {
      if (me?.id) {
        api.entities.CaregiverProfile.filter({ user_id: me.id })
          .then(profs => setProfile(profs?.[0] || null))
          .catch(() => {});
      }
    });
  }, []);

  const name = profile?.preferred_name || profile?.first_name || 'there';

  // Compute real stats from timesheets
  const approvedEarnings = timesheets
    .filter(t => t.status === 'approved')
    .reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);
  const pendingEarnings = timesheets
    .filter(t => ['completed', 'submitted'].includes(t.status))
    .reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);
  const rating = profile?.rating || 0;
  const totalShifts = profile?.total_shifts || timesheets.filter(t => ['completed', 'submitted', 'approved'].includes(t.status)).length;
  const memberSince = user?.created_date
    ? new Date(user.created_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '—';
  const memberMonths = user?.created_date
    ? Math.round((new Date() - new Date(user.created_date)) / (1000 * 60 * 60 * 24 * 30))
    : 0;

  return (
    <div className="flex flex-col bg-white min-h-screen">
      {/* Orange header */}
      <div className="bg-[#0288D1] px-4 pt-4 pb-4">
        <div className="flex items-center justify-between">
          <ZeypointLogo to="/app" size={26} />
          <div className="flex items-center gap-4">
            <Link to="/app/notifications" className="flex flex-col items-center relative">
              <Bell className="w-5 h-5 text-white" />
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-white text-[#0288D1] rounded-full text-[9px] font-bold flex items-center justify-center">2</span>
              <span className="text-white/80 text-[9px] mt-0.5">Alerts</span>
            </Link>
            <Link to="/app/profile/privacy" className="flex flex-col items-center">
              <Settings className="w-5 h-5 text-white" />
              <span className="text-white/80 text-[9px] mt-0.5">Settings</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="px-4 pt-4">
        {/* Profile info */}
        <div className="flex items-start gap-3 mb-2">
          <label className="relative block cursor-pointer group">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#2E1A47] to-[#0288D1] flex items-center justify-center text-white text-2xl font-bold shrink-0 overflow-hidden ring-2 ring-blue-100">
              {profile?.profile_photo
                ? <img src={profile.profile_photo} alt={name} className="w-full h-full object-cover" />
                : name[0]}
            </div>
            <div className="absolute inset-0 rounded-full flex items-center justify-center bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity">
              {uploadingPhoto ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <Camera className="w-6 h-6 text-white" />}
            </div>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploadingPhoto}
              onChange={async (e) => {
                const f = e.target.files[0];
                e.target.value = '';
                if (!f) return;
                setUploadingPhoto(true);
                try {
                  const { file_url } = await api.integrations.Core.UploadFile({ file: f });
                  if (profile?.id) {
                    await api.entities.CaregiverProfile.update(profile.id, { profile_photo: file_url });
                    setProfile({ ...profile, profile_photo: file_url });
                  } else {
                    const me = await api.auth.me();
                    const created = await api.entities.CaregiverProfile.create({ user_id: me?.id, profile_photo: file_url });
                    setProfile(created);
                  }
                } catch (err) {} finally { setUploadingPhoto(false); }
              }}
            />
          </label>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">{name}</h2>
                <p className="text-sm text-gray-500">{profile?.profession || '—'}</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-[10px] bg-yellow-100 text-yellow-700 font-semibold px-1.5 py-0.5 rounded-full">⭐ {rating > 0 ? rating.toFixed(1) : '—'}</span>
                  <span className="text-[10px] text-gray-400">({totalShifts} shifts)</span>
                </div>
                <div className="mt-1.5"><VerifiedBadge verificationStatus={profile?.verification_status} /></div>
              </div>
              <Link to="/app/profile/personal-info" className="px-3 py-1.5 border border-[#2E1A47] text-[#2E1A47] text-xs font-semibold rounded-xl flex items-center gap-1">
                <Edit className="w-3 h-3" /> Edit Profile
              </Link>
            </div>

          </div>
        </div>

        {/* Account Summary */}
        <h3 className="font-bold text-gray-900 mb-2 mt-3">Account Summary</h3>
        <div className="grid grid-cols-4 gap-2 mb-4">
          {[
            { icon: '💳', label: 'Earnings Balance', value: `$${approvedEarnings.toFixed(0)}`, sub: 'Available', color: 'text-[#2E1A47]' },
            { icon: '🔄', label: 'Pending Earnings', value: `$${pendingEarnings.toFixed(0)}`, sub: 'In review', color: 'text-[#0288D1]' },
            { icon: '⭐', label: 'Average Rating', value: rating > 0 ? rating.toFixed(1) : '—', sub: `${totalShifts} shifts`, color: 'text-[#29B6F6]' },
            { icon: '🛡', label: 'Member Since', value: memberSince, sub: `${memberMonths} months`, color: 'text-blue-600' },
          ].map(s => (
            <div key={s.label} className="bg-gray-50 rounded-xl p-2 text-center">
              <div className="text-base">{s.icon}</div>
              <p className={`text-xs font-bold ${s.color} mt-0.5`}>{s.value}</p>
              <p className="text-[8px] text-gray-400 leading-tight">{s.sub}</p>
            </div>
          ))}
        </div>

        {/* Earnings summary */}
        <h3 className="font-bold text-gray-900 mb-2 mt-3">This Week's Earnings</h3>
        <div className="mb-4">
          <CaregiverEarningsStrip profile={profile} />
        </div>

        {/* Contact details */}
        <h3 className="font-bold text-gray-900 mb-2 mt-3">Contact Details</h3>
        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm mb-4">
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-gray-400">Email</span>
              <span className="text-gray-900 font-medium text-right truncate">{user?.email || '—'}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-gray-400">Phone</span>
              <span className="text-gray-900 font-medium text-right">{profile?.phone || 'Not set'}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-gray-400">Emergency contact</span>
              <span className="text-gray-900 font-medium text-right">{profile?.emergency_contact_name ? `${profile.emergency_contact_name}${profile.emergency_contact_phone ? ' · ' + profile.emergency_contact_phone : ''}` : 'Not set'}</span>
            </div>
          </div>
          <Link to="/app/profile/personal-info" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0288D1]">
            <Edit className="w-3 h-3" /> Update contact details
          </Link>
        </div>

        {/* Sync to Google Calendar */}
        <div className="mb-4">
          <SyncToCalendarButton />
          <p className="text-[10px] text-gray-400 text-center mt-1.5">Downloads your confirmed shifts as a calendar file you can import into Google Calendar.</p>
        </div>

        {/* Menu items */}
        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm mb-4">
          {MENU_ITEMS.map((item, i) => {
            const content = (
              <>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base ${item.bg}`}>
                  {item.emoji}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-900">{item.label}</p>
                  <p className="text-xs text-gray-400">{item.sub}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300" />
              </>
            );
            return item.to ? (
              <Link key={i} to={item.to} className="w-full flex items-center gap-3 px-4 py-3.5 border-b border-gray-100 last:border-0 text-left">
                {content}
              </Link>
            ) : (
              <button key={i} className="w-full flex items-center gap-3 px-4 py-3.5 border-b border-gray-100 last:border-0 text-left">
                {content}
              </button>
            );
          })}
        </div>

        {/* Log out */}
        <button
          onClick={() => api.auth.logout('/')}
          className="w-full flex items-center justify-center gap-2 py-3.5 border border-gray-200 rounded-2xl text-sm font-semibold text-red-500 mb-3"
        >
          <LogOut className="w-4 h-4" /> Log Out
        </button>

        {/* Performance banner */}
        <div className="bg-purple-50 rounded-2xl p-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-bold text-[#2E1A47]">{totalShifts > 0 ? 'You\'re Doing Great!' : 'Start Your Journey'}</p>
            <span className="text-xl">🏆</span>
          </div>
          <p className="text-xs text-gray-500 mb-2">
            {totalShifts > 0
              ? `You've completed ${totalShifts} shift${totalShifts !== 1 ? 's' : ''}. Keep up the amazing work!`
              : 'Pick up your first shift to start earning and build your track record.'}
          </p>
          <div className="h-2 bg-white rounded-full overflow-hidden">
            <div className="h-full bg-[#2E1A47] rounded-full" style={{ width: `${Math.min(100, totalShifts * 10)}%` }} />
          </div>
          <p className="text-xs font-bold text-[#2E1A47] mt-1">{Math.min(100, totalShifts * 10)}%</p>
        </div>

        <p className="text-center text-[10px] text-gray-400 mb-4">Zeypoint Caregiver App · Version 2.4.1 (1024)</p>
      </div>
    </div>
  );
}



const MENU_ITEMS = [
  { emoji: '👤', bg: 'bg-purple-100', label: 'Personal Information', sub: 'Update your personal and contact details', to: '/app/profile/personal-info' },
  { emoji: '📄', bg: 'bg-blue-100', label: 'Documents & Certificates', sub: 'Manage your important documents', to: '/app/profile/documents' },
  { emoji: '🏦', bg: 'bg-green-100', label: 'Payment Methods & Earnings', sub: 'Add or update your payment information', to: '/app/profile/payments' },
  { emoji: '⏱', bg: 'bg-green-100', label: 'Time Tracking', sub: 'Clock in/out and view timesheets', to: '/app/time-tracking' },
  { emoji: '💸', bg: 'bg-green-100', label: 'Payout Dashboard', sub: 'Processed payments, pending shifts & earnings', to: '/app/payouts' },
  { emoji: '🔔', bg: 'bg-blue-100', label: 'Notifications', sub: 'View your recent notifications', to: '/app/notifications' },
  { emoji: '🤝', bg: 'bg-blue-100', label: 'Facility Relationships', sub: 'Continuity circle invitations and active teams', to: '/app/relationships' },
  { emoji: '🎁', bg: 'bg-purple-100', label: 'ZEYPOINT Rewards', sub: 'Offers, rewards, referrals and terms', to: '/app/rewards' },
  { emoji: '⚙️', bg: 'bg-blue-100', label: 'Communication Preferences', sub: 'Manage marketing consent and unsubscribe', to: '/app/preferences' },
  { emoji: '🔒', bg: 'bg-purple-100', label: 'Privacy & Security', sub: 'Manage your privacy and security settings', to: '/app/profile/privacy' },
  { emoji: '❓', bg: 'bg-blue-100', label: 'Help & Support', sub: 'Get help and view support resources', to: '/app/profile/help' },
];