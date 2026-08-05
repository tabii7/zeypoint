import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import {
  Bell, Calendar, Search, FileText, Wallet, Users, ChevronRight, MapPin,
  Clock, Star, Camera, Loader2, CalendarCheck, Sparkles, ArrowRight,
  TrendingUp, Award, CheckCircle2
} from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
import ProfileCompletionCard from '@/components/zeypoint/ProfileCompletionCard';

export default function CaregiverHome() {
  const [user, setUser] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [nextAssignment, setNextAssignment] = useState(null);
  const [nextShift, setNextShift] = useState(null);
  const [profile, setProfile] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [weeklyEarnings, setWeeklyEarnings] = useState(0);
  const [goal, setGoal] = useState(800);

  async function handlePhotoChange(e) {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    setUploadingPhoto(true);
    try {
      const { file_url } = await api.integrations.Core.UploadFile({ file: f });
      let p = profile;
      if (p?.id) {
        await api.entities.CaregiverProfile.update(p.id, { profile_photo: file_url });
        setProfile({ ...p, profile_photo: file_url });
      } else if (user?.id) {
        const created = await api.entities.CaregiverProfile.create({ user_id: user.id, profile_photo: file_url });
        setProfile(created);
      } else {
        const me = await api.auth.me();
        if (me?.id) {
          const created = await api.entities.CaregiverProfile.create({ user_id: me.id, profile_photo: file_url });
          setProfile(created);
        }
      }
    } catch (err) {} finally { setUploadingPhoto(false); }
  }

  useEffect(() => {
    api.auth.me().then(u => {
      setUser(u);
      api.entities.CaregiverProfile.filter({ user_id: u.id })
        .then(list => setProfile(list && list[0]))
        .catch(() => {});
      api.entities.EarningsGoal.filter({ user_id: u.id })
        .then(g => setGoal(g?.[0]?.target_amount || 800))
        .catch(() => {});
    }).catch(() => {});

    api.entities.Shift.list('-date', 8)
      .then(list => setShifts((list || []).filter(s => s.status === 'published').slice(0, 4)))
      .catch(() => setShifts(DEMO_SHIFTS));

    api.entities.ShiftApplication.filter({ application_status: 'assigned' }, 'shift_date', 20)
      .then(apps => {
        const upcoming = (apps || []).filter(a => {
          if (!a.shift_date) return true;
          return new Date(a.shift_date + 'T00:00:00') >= new Date(new Date().toDateString());
        }).sort((a, b) => (a.shift_date || '').localeCompare(b.shift_date || ''));
        setAssignments(upcoming);
        if (upcoming.length) {
          const next = upcoming[0];
          setNextAssignment(next);
          api.entities.Shift.get(next.shift_id).then(s => setNextShift(s)).catch(() => setNextShift(null));
        }
      })
      .catch(() => {});

    api.entities.Timesheet.filter({}, '-shift_date', 50)
      .then(ts => {
        const now = new Date();
        const day = now.getDay() || 7;
        const monday = new Date(now); monday.setHours(0, 0, 0, 0); monday.setDate(now.getDate() - (day - 1));
        const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6); sunday.setHours(23, 59, 59, 999);
        const weekly = (ts || []).filter(t => {
          if (!['approved', 'completed'].includes(t.status)) return false;
          if (!t.shift_date) return false;
          const d = new Date(t.shift_date + 'T00:00:00');
          return d >= monday && d <= sunday;
        }).reduce((s, t) => s + (t.net_pay || t.gross_pay || 0), 0);
        setWeeklyEarnings(weekly);
      })
      .catch(() => {});
  }, []);

  const firstName = profile?.preferred_name?.trim() || profile?.first_name?.trim() || (user?.full_name?.split(' ')[0]) || 'there';
  const greeting = getGreeting();
  const progressPct = goal > 0 ? Math.min(100, Math.round((weeklyEarnings / goal) * 100)) : 0;
  const daysToPayout = daysUntilFriday();

  return (
    <div className="flex flex-col min-h-screen bg-[#F6F8FB]">
      {/* Header */}
      <div className="zey-gradient-hero px-5 pt-5 pb-16 rounded-b-[28px] relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/5" />
        <div className="flex items-center justify-between relative z-10">
          <ZeypointLogo size={26} to="/app" />
          <div className="flex items-center gap-4">
            <Link to="/caregiver/calendar" className="relative">
              <Calendar className="w-5 h-5 text-white/90" />
            </Link>
            <Link to="/app/notifications" className="relative">
              <Bell className="w-5 h-5 text-white/90" />
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-[#FFC107] text-[#2E1A47] rounded-full text-[9px] font-extrabold flex items-center justify-center">2</span>
            </Link>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between relative z-10">
          <div>
            <p className="text-white/70 text-[13px]">{greeting},</p>
            <h1 className="text-[26px] font-extrabold text-white leading-tight">{firstName}</h1>
            <div className="mt-2 inline-flex items-center gap-1.5 bg-white/15 backdrop-blur rounded-full px-2.5 py-1">
              <Star className="w-3 h-3 text-[#FFC107] fill-[#FFC107]" />
              <span className="text-white text-[11px] font-semibold">{profile?.rating ? `${profile.rating.toFixed(1)} · Trusted` : 'New Caregiver'}</span>
            </div>
          </div>
          <label className="relative w-16 h-16 rounded-2xl overflow-hidden shrink-0 cursor-pointer group shadow-lg">
            {profile?.profile_photo
              ? <img src={profile.profile_photo} alt={firstName} className="w-16 h-16 object-cover" />
              : <div className="w-16 h-16 bg-white/20 backdrop-blur flex items-center justify-center text-white text-2xl font-extrabold">{firstName[0]?.toUpperCase()}</div>}
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-active:opacity-100 transition-opacity">
              {uploadingPhoto ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <Camera className="w-5 h-5 text-white" />}
            </div>
            <input type="file" accept="image/*" className="hidden" disabled={uploadingPhoto} onChange={handlePhotoChange} />
          </label>
        </div>
      </div>

      {/* Body */}
      <div className="px-4 -mt-10 relative z-10 space-y-5 pb-6">
        {/* Active Shifts */}
        <section>
          <SectionHeader title="Active Shifts" link={assignments.length ? "/app/my-shifts" : null} linkLabel={assignments.length > 1 ? `${assignments.length} upcoming` : 'View all'} />
          {nextAssignment ? (
            <Link to={`/app/shifts/${nextAssignment.shift_id}`} className="block bg-white rounded-2xl p-4 shadow-soft border border-gray-100">
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#159447] bg-green-50 px-2 py-1 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Confirmed
                </span>
                <span className="text-[11px] text-gray-400">{fmtDate(nextAssignment.shift_date)}</span>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#2E1A47]/10 flex items-center justify-center shrink-0">
                  <CalendarCheck className="w-6 h-6 text-[#2E1A47]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900 truncate">{nextAssignment.facility_name}</p>
                  <span className="inline-block mt-0.5 bg-[#2E1A47] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{nextAssignment.position}</span>
                  {nextShift && (
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center gap-1.5 text-[12px] text-gray-500">
                        <MapPin className="w-3 h-3" /> {nextShift.city || 'Atlanta'}{nextShift.state ? `, ${nextShift.state}` : ''}
                      </div>
                      <div className="flex items-center gap-1.5 text-[12px] text-gray-500">
                        <Clock className="w-3 h-3" /> {nextShift.start_time}–{nextShift.end_time} ({nextShift.duration_hours || 8}h)
                      </div>
                    </div>
                  )}
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400 shrink-0 mt-1" />
              </div>
              {nextShift && nextShift.hourly_rate > 0 && (
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                  <p className="text-[#159447] font-extrabold">${((nextShift.hourly_rate * (nextShift.duration_hours || 8)) * 0.88).toFixed(0)} <span className="text-[11px] font-medium text-gray-400">net</span></p>
                  <span className="text-[11px] bg-green-50 text-[#159447] font-semibold px-2.5 py-1 rounded-full">{nextShift.shift_type || 'Day'} shift</span>
                </div>
              )}
            </Link>
          ) : (
            <div className="bg-white rounded-2xl p-5 shadow-soft border border-gray-100 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-[#0288D1]/10 flex items-center justify-center shrink-0">
                <Calendar className="w-6 h-6 text-[#0288D1]" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-gray-900 text-sm">No active shifts</p>
                <p className="text-[12px] text-gray-500 mt-0.5">Pick up a shift that fits your schedule.</p>
              </div>
              <Link to="/app/shifts" className="px-3.5 py-2.5 bg-[#0288D1] text-white text-[12px] font-bold rounded-xl flex items-center gap-1">Find <ArrowRight className="w-3 h-3" /></Link>
            </div>
          )}
        </section>

        {/* Earnings progress */}
        <section>
          <SectionHeader title="Earnings Progress" link="/app/profile/payments" linkLabel="Details" />
          <div className="bg-white rounded-2xl p-4 shadow-soft border border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-[12px] text-gray-500 font-medium">This week</p>
                <p className="text-2xl font-extrabold text-gray-900">${weeklyEarnings.toFixed(0)}</p>
              </div>
              <div className="text-right">
                <p className="text-[12px] text-gray-500 font-medium">Goal</p>
                <p className="text-base font-bold text-[#0288D1]">${goal.toFixed(0)}</p>
              </div>
            </div>
            <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#0288D1] to-[#4FC3F7] rounded-full transition-all" style={{ width: `${progressPct}%` }} />
            </div>
            <div className="flex items-center justify-between mt-3">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#159447]">
                <TrendingUp className="w-3.5 h-3.5" /> {progressPct}% of weekly goal
              </span>
              <span className="text-[11px] text-gray-400">Next payout in {daysToPayout}d</span>
            </div>
          </div>
        </section>

        {/* Profile completion quick links */}
        <section>
          <SectionHeader title="Complete Your Profile" link="/app/profile" />
          <ProfileCompletionCard profile={profile} />
        </section>

        {/* AI Matches entry */}
        <Link to="/app/matches" className="block bg-gradient-to-r from-[#0288D1] to-[#4FC3F7] rounded-2xl p-4 shadow-soft">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-white font-bold text-sm">Your AI Matches</p>
                <p className="text-white/80 text-[12px] mt-0.5">Scored shifts with secure-match alerts</p>
              </div>
            </div>
            <div className="bg-white text-[#0288D1] text-[11px] font-bold px-3 py-2 rounded-xl flex items-center gap-1">Open <ArrowRight className="w-3 h-3" /></div>
          </div>
        </Link>

        {/* Quick actions */}
        <section>
          <SectionHeader title="Quick Actions" />
          <div className="grid grid-cols-4 gap-3">
            <QuickAction icon={Search} label="Find Shifts" to="/app/shifts" tone="blue" />
            <QuickAction icon={CalendarCheck} label="My Shifts" to="/app/my-shifts" tone="purple" />
            <QuickAction icon={Wallet} label="Earnings" to="/app/profile/payments" tone="green" />
            <QuickAction icon={FileText} label="Documents" to="/app/profile/documents" tone="amber" />
          </div>
        </section>

        {/* Recommended */}
        <section>
          <SectionHeader title="Recommended For You" link="/app/shifts" linkLabel="See all" />
          <div className="space-y-3">
            {(shifts.length ? shifts : DEMO_SHIFTS).slice(0, 3).map(s => <MiniShiftCard key={s.id} shift={s} />)}
          </div>
        </section>

        {/* Rewards + Refer */}
        <div className="grid grid-cols-2 gap-3">
          <Link to="/app/rewards" className="block bg-gradient-to-br from-[#2E1A47] to-[#0288D1] rounded-2xl p-4 shadow-soft">
            <Award className="w-5 h-5 text-white/90" />
            <p className="text-white font-bold text-sm mt-2">Rewards</p>
            <p className="text-white/70 text-[11px] mt-0.5">Bonuses & perks</p>
          </Link>
          <Link to="/app/refer" className="block bg-white rounded-2xl p-4 shadow-soft border border-gray-100">
            <Users className="w-5 h-5 text-[#0288D1]" />
            <p className="font-bold text-gray-900 text-sm mt-2">Refer a friend</p>
            <p className="text-[11px] text-gray-500 mt-0.5">Earn $150</p>
          </Link>
        </div>
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function daysUntilFriday() {
  const d = new Date().getDay();
  return d === 5 ? 0 : (5 - d + 7) % 7 || 7;
}

function fmtDate(d) {
  if (!d) return '';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function SectionHeader({ title, link, linkLabel = 'View all' }) {
  return (
    <div className="flex items-center justify-between mb-2.5">
      <h3 className="text-[15px] font-bold text-gray-900">{title}</h3>
      {link && <Link to={link} className="text-[12px] text-[#0288D1] font-semibold">{linkLabel}</Link>}
    </div>
  );
}

function QuickAction({ icon: Icon, label, to, tone }) {
  const tones = {
    blue: 'bg-[#0288D1]/10 text-[#0288D1]',
    purple: 'bg-[#2E1A47]/10 text-[#2E1A47]',
    green: 'bg-[#159447]/10 text-[#159447]',
    amber: 'bg-[#FFC107]/15 text-[#B8860B]',
  };
  return (
    <Link to={to} className="flex flex-col items-center gap-1.5">
      <div className={`w-[54px] h-[54px] rounded-2xl flex items-center justify-center ${tones[tone]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <span className="text-[10px] font-semibold text-gray-600 text-center leading-tight">{label}</span>
    </Link>
  );
}

function MiniShiftCard({ shift }) {
  const net = (shift.hourly_rate * (shift.duration_hours || 8) * 0.88).toFixed(0);
  return (
    <Link to={`/app/shifts/${shift.id}`} className="flex items-center gap-3 bg-white border border-gray-100 rounded-2xl p-3 shadow-soft">
      <div className="w-11 h-11 rounded-xl bg-[#2E1A47]/10 flex items-center justify-center shrink-0">
        <CalendarCheck className="w-5 h-5 text-[#2E1A47]" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-[13px] text-gray-900 truncate">{shift.facility_name}</p>
        <p className="text-[11px] text-gray-500">{shift.city || 'Atlanta'}{shift.state ? `, ${shift.state}` : ''}</p>
        <p className="text-[12px] text-[#0288D1] font-bold mt-0.5">${net} <span className="text-[10px] font-medium text-gray-400">net</span></p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className="text-[10px] font-bold text-gray-400">${shift.hourly_rate}/hr</span>
        <span className="bg-[#2E1A47] text-white text-[9px] font-bold px-1.5 py-0.5 rounded">{shift.position}</span>
      </div>
    </Link>
  );
}

const DEMO_SHIFTS = [
  { id: 'd1', facility_name: 'Sunflower Care Facility', city: 'Norcross', state: 'GA', hourly_rate: 22, duration_hours: 8, position: 'CNA', date: 'Jul 25' },
  { id: 'd2', facility_name: 'Emma Tony\'s Care Facility', city: 'Atlanta', state: 'GA', hourly_rate: 21, duration_hours: 8, position: 'PCA', date: 'Jul 26' },
  { id: 'd3', facility_name: 'Belmont Commons AL', city: 'Smyrna', state: 'GA', hourly_rate: 24, duration_hours: 8, position: 'CNA', date: 'Jul 27' },
];