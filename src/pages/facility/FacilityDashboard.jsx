import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { Link } from 'react-router-dom';
import { CalendarPlus, Users, ClipboardList, Wallet, TrendingUp, AlertCircle, ArrowRight } from 'lucide-react';
import { StatusBadge, ShiftTypeChip, RatingStars } from '@/components/zeypoint/UiKit';
import FacilityInfoCard from '@/components/zeypoint/FacilityInfoCard';

export default function FacilityDashboard() {
  const [user, setUser] = useState(null);
  const [facility, setFacility] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const me = await api.auth.me();
        setUser(me);
        const facs = await api.entities.Facility.filter({ created_by_id: me.id });
        const myFacility = facs[0] || null;
        setFacility(myFacility);
        if (myFacility) {
          const myShifts = await api.entities.Shift.filter({ facility_id: myFacility.id }, '-date', 20);
          setShifts(myShifts);
          const shiftIds = myShifts.map(s => s.id);
          if (shiftIds.length) {
            const apps = await api.entities.ShiftApplication.filter({ facility_id: myFacility.id });
            setApplications(apps);
          }
        }
      } catch (e) {
        // demo fallback
        setShifts([
          { id: 'd1', facility_name: 'Willow Harbor', position: 'CNA', date: '2026-07-22', start_time: '07:00', end_time: '15:00', hourly_rate: 28, openings: 2, filled: 0, status: 'published', shift_type: 'Day' },
          { id: 'd2', facility_name: 'Cedar Ridge', position: 'LPN', date: '2026-07-23', start_time: '15:00', end_time: '23:00', hourly_rate: 35, openings: 1, filled: 0, status: 'published', shift_type: 'Evening' },
        ]);
        setApplications([
          { id: 'a1', caregiver_name: 'Maria Johnson', caregiver_profession: 'CNA', position: 'CNA', shift_date: '2026-07-22', application_status: 'applied' },
          { id: 'a2', caregiver_name: 'James Chen', caregiver_profession: 'LPN', position: 'LPN', shift_date: '2026-07-23', application_status: 'shortlisted' },
        ]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-[#667085]">Loading dashboard…</div>;
  }

  const activeShifts = shifts.filter(s => s.status === 'published' || s.status === 'partially_filled');
  const pendingApps = applications.filter(a => a.application_status === 'applied');
  const totalOpenings = shifts.reduce((sum, s) => sum + (s.openings || 0), 0);
  const totalFilled = shifts.reduce((sum, s) => sum + (s.filled || 0), 0);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      {/* Greeting */}
      <div className="mb-6">
        <p className="text-sm text-[#667085]">Welcome back,</p>
        <h1 className="text-2xl font-extrabold text-[#172033]">{facility?.display_name || facility?.organization_name || 'Facility'} Team 👋</h1>
        <p className="text-sm text-[#667085] mt-1">{facility ? `${facility.city}, ${facility.state}` : 'Set up your facility to start posting shifts.'}</p>
      </div>

      {/* Onboarding banner if no facility */}
      {!facility && (
        <div className="mb-6 p-5 bg-gradient-to-r from-[#2E1A47] to-[#5A2AA8] rounded-2xl text-white flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-6 h-6 shrink-0" />
            <div>
              <p className="font-semibold">Complete your facility profile</p>
              <p className="text-sm text-white/70">Add your facility details to start posting shifts and receiving applications.</p>
            </div>
          </div>
          <Link to="/facility/setup" className="px-4 py-2 bg-white text-[#2E1A47] rounded-lg font-semibold text-sm">Get started</Link>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={ClipboardList} label="Active Shifts" value={activeShifts.length} color="purple" />
        <StatCard icon={Users} label="Pending Applications" value={pendingApps.length} color="orange" />
        <StatCard icon={TrendingUp} label="Openings Filled" value={`${totalFilled}/${totalOpenings}`} color="green" />
        <StatCard icon={Wallet} label="This Month Spend" value="$0" color="blue" />
      </div>

      {/* Quick actions */}
      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <Link to="/facility/post" className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-[#E6E8EF] hover:border-[#0288D1] transition-colors">
          <div className="w-11 h-11 rounded-xl bg-[#0288D1]/10 flex items-center justify-center"><CalendarPlus className="w-5 h-5 text-[#0288D1]" /></div>
          <div><p className="font-semibold text-[#172033]">Post a Shift</p><p className="text-xs text-[#667085]">Create a new opening</p></div>
        </Link>
        <Link to="/facility/shifts" className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-[#E6E8EF] hover:border-[#2E1A47] transition-colors">
          <div className="w-11 h-11 rounded-xl bg-[#2E1A47]/10 flex items-center justify-center"><ClipboardList className="w-5 h-5 text-[#2E1A47]" /></div>
          <div><p className="font-semibold text-[#172033]">Manage Shifts</p><p className="text-xs text-[#667085]">Edit or cancel openings</p></div>
        </Link>
        <Link to="/facility/applications" className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-[#E6E8EF] hover:border-[#2E1A47] transition-colors">
          <div className="w-11 h-11 rounded-xl bg-[#2E1A47]/10 flex items-center justify-center"><Users className="w-5 h-5 text-[#2E1A47]" /></div>
          <div><p className="font-semibold text-[#172033]">Review Applications</p><p className="text-xs text-[#667085]">Assign caregivers</p></div>
        </Link>
      </div>

      {/* Recent applications */}
      <div className="bg-white rounded-2xl border border-[#E6E8EF] p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-[#172033]">Recent Applications</h2>
          <Link to="/facility/applications" className="text-sm font-semibold text-[#0288D1] flex items-center gap-1">See all <ArrowRight className="w-4 h-4" /></Link>
        </div>
        {applications.length === 0 ? (
          <p className="text-sm text-[#667085] py-6 text-center">No applications yet. Post a shift to start receiving them.</p>
        ) : (
          <div className="space-y-3">
            {applications.slice(0, 4).map(app => (
              <div key={app.id} className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F5FB]">
                <div className="w-10 h-10 rounded-full bg-[#2E1A47]/10 flex items-center justify-center text-[#2E1A47] font-semibold">
                  {app.caregiver_name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[#172033] text-sm truncate">{app.caregiver_name}</p>
                  <p className="text-xs text-[#667085]">{app.caregiver_profession || app.position} · {app.shift_date}</p>
                </div>
                <StatusBadge status={app.application_status} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active shifts */}
      <div className="bg-white rounded-2xl border border-[#E6E8EF] p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-[#172033]">Your Active Shifts</h2>
          <Link to="/facility/shifts" className="text-sm font-semibold text-[#0288D1] flex items-center gap-1">See all <ArrowRight className="w-4 h-4" /></Link>
        </div>
        {shifts.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-[#667085] mb-4">You haven't posted any shifts yet.</p>
            <Link to="/facility/post" className="inline-flex items-center gap-2 px-4 py-2 bg-[#0288D1] text-white rounded-lg font-semibold text-sm"><CalendarPlus className="w-4 h-4" /> Post your first shift</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {shifts.slice(0, 5).map(shift => (
              <div key={shift.id} className="flex items-center gap-3 p-3 rounded-xl border border-[#E6E8EF]">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <ShiftTypeChip type={shift.shift_type} />
                    <span className="font-semibold text-[#172033] text-sm">{shift.position}</span>
                  </div>
                  <p className="text-xs text-[#667085]">{shift.date} · {shift.start_time}–{shift.end_time} · ${shift.hourly_rate}/hr</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#667085]">{shift.filled || 0}/{shift.openings || 1} filled</p>
                  <StatusBadge status={shift.status} className="mt-1" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Facility Information (password-gated edit) */}
      {facility && (
        <div className="mt-6">
          <FacilityInfoCard facility={facility} onUpdate={setFacility} />
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  const colors = {
    purple: 'bg-[#2E1A47]/10 text-[#2E1A47]',
    orange: 'bg-[#0288D1]/10 text-[#0288D1]',
    green: 'bg-[#159447]/10 text-[#159447]',
    blue: 'bg-blue-50 text-blue-700',
  };
  return (
    <div className="bg-white rounded-2xl border border-[#E6E8EF] p-4">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${colors[color]}`}><Icon className="w-5 h-5" /></div>
      <p className="text-2xl font-extrabold text-[#172033]">{value}</p>
      <p className="text-xs text-[#667085]">{label}</p>
    </div>
  );
}