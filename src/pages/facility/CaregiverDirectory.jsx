import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { Page, PageHeader, Card, LoadingState, EmptyState } from '@/components/zeypoint/FacilityShell';
import { useFacility } from '@/components/zeypoint/FacilityProvider';
import { Contact, Search, Star, MapPin, ShieldCheck } from 'lucide-react';
import VerifiedBadge from '@/components/zeypoint/VerifiedBadge';

const PROFESSIONS = ['PCA', 'CNA', 'CMA', 'Medication Aide', 'LPN', 'LVN', 'RN', 'Caregiver', 'Home Health Aide', 'Direct Support Professional', 'Medical Assistant', 'Hospitality Support Worker'];

export default function CaregiverDirectory() {
  const { facility } = useFacility();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('all');

  useEffect(() => {
    (async () => {
      try {
        const list = await api.entities.CaregiverProfile.filter({ verification_status: 'verified' }).catch(() => []);
        setProfiles(list || []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = profiles.filter((p) => {
    if (role !== 'all' && p.profession !== role) return false;
    if (query && !`${p.first_name} ${p.last_name} ${p.city} ${p.county || ''}`.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  if (loading) return <Page><LoadingState label="Loading caregivers…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Caregiver Directory" subtitle="Verified, eligible caregivers. Only facility-safe information is shown — no private documents." />
      <div className="flex gap-3 mb-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, city, county…" className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#E6E8EF] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2E1A47]/20" />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="px-4 py-2.5 rounded-xl border border-[#E6E8EF] bg-white text-sm">
          <option value="all">All roles</option>
          {PROFESSIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      {filtered.length === 0 ? (
        <EmptyState icon={Contact} title="No verified caregivers found" message="Verified caregivers in your area will appear here. Adjust your search or role filter." />
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {filtered.map((p) => (
            <Card key={p.id}>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#2E1A47]/10 flex items-center justify-center text-[#2E1A47] font-semibold">{(p.first_name?.[0] || '')}{(p.last_name?.[0] || '')}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[#172033]">{p.first_name} {p.last_name}</p>
                  <p className="text-sm text-[#667085]">{p.profession} · {p.years_experience || 0} yrs</p>
                  <p className="text-xs text-[#667085] flex items-center gap-1 mt-0.5"><MapPin className="w-3 h-3" /> {p.city || '—'}, {p.state || ''}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[#E6E8EF]">
                <VerifiedBadge verificationStatus={p.verification_status} />
                {p.rating ? <span className="text-xs text-[#667085] flex items-center gap-1"><Star className="w-3 h-3 text-[#0288D1]" /> {p.rating.toFixed(1)}</span> : null}
                <span className="text-xs text-[#667085] ml-auto">{p.total_shifts || 0} shifts</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}