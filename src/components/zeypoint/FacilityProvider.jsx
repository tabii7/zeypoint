import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '@/api/apiClient';

const FacilityContext = createContext(null);
export const useFacility = () => useContext(FacilityContext);

export const notFictional = (r) => r && r.fictional !== true;

export function FacilityProvider({ children }) {
  const [user, setUser] = useState(null);
  const [facility, setFacility] = useState(null);
  const [org, setOrg] = useState(null);
  const [locations, setLocations] = useState([]);
  const [membership, setMembership] = useState(null);
  const [badges, setBadges] = useState({ applicants: 0, timesheets: 0, alerts: 0, messages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const me = await api.auth.me();
      setUser(me);
      const facs = await api.entities.Facility.filter({ created_by_id: me.id });
      const f = facs && facs[0] ? facs[0] : null;
      setFacility(f);
      try {
        const orgs = await api.entities.FacilityOrganization.filter({ created_by_id: me.id });
        setOrg(orgs && orgs[0] ? orgs[0] : null);
      } catch {}
      try {
        const mbs = await api.entities.FacilityMembership.filter({ user_id: me.id });
        setMembership(mbs && mbs[0] ? mbs[0] : null);
      } catch {}
      if (f) {
        try {
          const locs = await api.entities.FacilityLocation.filter({ organization_id: f.id });
          setLocations(locs || []);
        } catch {}
        const [apps, ts, reps, threads] = await Promise.all([
          api.entities.ShiftApplication.filter({ facility_id: f.id }).catch(() => []),
          api.entities.Timesheet.filter({ facility_id: f.id }).catch(() => []),
          api.entities.ReplacementRequest.filter({ facility_id: f.id }).catch(() => []),
          api.entities.MessageThread.filter({}).catch(() => []),
        ]);
        const myThreads = (threads || []).filter(
          (t) => Array.isArray(t.participant_ids) && t.participant_ids.includes(me.id) && !t.closed
        );
        setBadges({
          applicants: (apps || []).filter((a) => a.application_status === 'applied' && notFictional(a)).length,
          timesheets: (ts || []).filter((t) => ['completed', 'submitted'].includes(t.status) && notFictional(t)).length,
          alerts: (reps || []).filter((r) => r.status === 'open').length,
          messages: myThreads.length,
        });
      }
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line
  }, []);

  return (
    <FacilityContext.Provider value={{ user, facility, org, locations, membership, badges, loading, error, reload: load }}>
      {children}
    </FacilityContext.Provider>
  );
}