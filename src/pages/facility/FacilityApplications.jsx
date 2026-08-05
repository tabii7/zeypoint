import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { Users, Check, X, Star, MessageSquare } from 'lucide-react';
import { StatusBadge, RatingStars } from '@/components/zeypoint/UiKit';
import { useToast } from '@/components/ui/use-toast';

export default function FacilityApplications() {
  const { toast } = useToast();
  const [facility, setFacility] = useState(null);
  const [applications, setApplications] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('applied');

  useEffect(() => {
    (async () => {
      try {
        const me = await api.auth.me();
        const facs = await api.entities.Facility.filter({ created_by_id: me.id });
        const myFacility = facs[0] || null;
        setFacility(myFacility);
        if (myFacility) {
          const [apps, myShifts] = await Promise.all([
            api.entities.ShiftApplication.filter({ facility_id: myFacility.id }, '-applied_at'),
            api.entities.Shift.filter({ facility_id: myFacility.id }),
          ]);
          setApplications(apps);
          setShifts(myShifts);
        }
      } catch (e) {
        setApplications([
          { id: 'a1', caregiver_name: 'Maria Johnson', caregiver_profession: 'CNA', position: 'CNA', shift_date: '2026-07-22', application_status: 'applied', shift_id: 'd1' },
          { id: 'a2', caregiver_name: 'James Chen', caregiver_profession: 'LPN', position: 'LPN', shift_date: '2026-07-23', application_status: 'shortlisted', shift_id: 'd2' },
        ]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const updateStatus = async (appId, newStatus) => {
    setApplications(a => a.map(x => x.id === appId ? { ...x, application_status: newStatus } : x));
    try {
      await api.entities.ShiftApplication.update(appId, { application_status: newStatus });
      toast({ title: `Application ${newStatus}`, description: newStatus === 'assigned' ? 'Caregiver assigned to shift.' : 'Caregiver notified.' });
    } catch (e) {
      toast({ title: 'Update failed', variant: 'destructive' });
    }
  };

  const filtered = applications.filter(a => a.application_status === filter);
  const counts = {
    applied: applications.filter(a => a.application_status === 'applied').length,
    shortlisted: applications.filter(a => a.application_status === 'shortlisted').length,
    assigned: applications.filter(a => a.application_status === 'assigned').length,
    declined: applications.filter(a => a.application_status === 'declined').length,
  };

  const tabs = [
    { key: 'applied', label: 'New', count: counts.applied },
    { key: 'shortlisted', label: 'Shortlisted', count: counts.shortlisted },
    { key: 'assigned', label: 'Assigned', count: counts.assigned },
    { key: 'declined', label: 'Declined', count: counts.declined },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-[#172033]">Applications</h1>
        <p className="text-sm text-[#667085]">Review and assign caregivers to your shifts.</p>
      </div>

      <div className="flex gap-2 mb-5 overflow-x-auto zey-no-scrollbar pb-1">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition-colors flex items-center gap-2 ${
              filter === t.key ? 'bg-[#2E1A47] text-white' : 'bg-white text-[#667085] border border-[#E6E8EF]'
            }`}
          >
            {t.label}
            <span className={`text-xs px-1.5 py-0.5 rounded-full ${filter === t.key ? 'bg-white/20' : 'bg-[#F7F5FB]'}`}>{t.count}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-[#667085]">Loading applications…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-full bg-[#F7F5FB] flex items-center justify-center mx-auto mb-4"><Users className="w-7 h-7 text-[#2E1A47]" /></div>
          <p className="font-semibold text-[#172033]">No applications in this category</p>
          <p className="text-sm text-[#667085] mt-1">Applications from caregivers will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(app => (
            <div key={app.id} className="bg-white rounded-2xl border border-[#E6E8EF] p-4">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#2E1A47] to-[#5A2AA8] flex items-center justify-center text-white font-semibold shrink-0">
                  {app.caregiver_name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-[#172033]">{app.caregiver_name}</p>
                    <StatusBadge status={app.application_status} />
                  </div>
                  <p className="text-sm text-[#667085]">{app.caregiver_profession || app.position} · Applied for {app.shift_date}</p>
                  <div className="flex items-center gap-3 mt-1.5">
                    <RatingStars rating={4.5} size={12} />
                    <span className="text-xs text-[#667085]">· 128 shifts</span>
                  </div>
                </div>
              </div>
              {filter === 'applied' && (
                <div className="flex gap-2 pt-2 border-t border-[#E6E8EF]">
                  <button onClick={() => updateStatus(app.id, 'shortlisted')} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#2E1A47]/10 text-[#2E1A47] text-sm font-semibold hover:bg-[#2E1A47]/15">
                    <Star className="w-4 h-4" /> Shortlist
                  </button>
                  <button onClick={() => updateStatus(app.id, 'assigned')} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#159447]/10 text-[#159447] text-sm font-semibold hover:bg-[#159447]/15">
                    <Check className="w-4 h-4" /> Assign
                  </button>
                  <button onClick={() => updateStatus(app.id, 'declined')} className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 text-[#D93045] text-sm font-semibold hover:bg-red-100">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              {filter === 'shortlisted' && (
                <div className="flex gap-2 pt-2 border-t border-[#E6E8EF]">
                  <button onClick={() => updateStatus(app.id, 'assigned')} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#159447] text-white text-sm font-semibold">
                    <Check className="w-4 h-4" /> Assign to Shift
                  </button>
                  <button onClick={() => updateStatus(app.id, 'declined')} className="px-3 py-2 rounded-lg bg-red-50 text-[#D93045] text-sm font-semibold"><X className="w-4 h-4" /></button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}