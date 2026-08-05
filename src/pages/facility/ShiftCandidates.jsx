import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { Loader2, MapPin, Star, ShieldCheck, AlertTriangle, ChevronRight, Sparkles, Award, Clock } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

// Facility view: ranked AI candidate recommendations for one posted shift.
// Respects privacy — facilities see match %, license status, experience, distance,
// reliability and compliance status, never private documents or exact addresses.

function facilityLabel(m) {
  if (!m.eligible) return { label: 'Not Eligible', color: '#D93045' };
  if (m.classification === 'Exceptional Match' || m.classification === 'Strong Match') return { label: 'Ready to Book', color: '#159447' };
  if (m.classification === 'Good Match') return { label: 'Qualified — Confirmation Needed', color: '#0288D1' };
  if (m.classification === 'Possible Match') return { label: 'Backup Candidate', color: '#FFA000' };
  return { label: 'Credential Review Required', color: '#9E9E9E' };
}

export default function ShiftCandidates() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [shift, setShift] = useState(null);
  const [matches, setMatches] = useState([]);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    (async () => {
      try {
        const res = await api.functions.invoke('getShiftCandidates', { shift_id: id });
        setShift(res.data.shift);
        setMatches(res.data.matches || []);
      } catch (e) {}
      setLoading(false);
    })();
  }, [id]);

  const filters = [
    { id: 'all', label: 'All' },
    { id: 'ready', label: 'Ready to Book' },
    { id: 'qualified', label: 'Qualified' },
    { id: 'backup', label: 'Backup' },
    { id: 'ineligible', label: 'Not Eligible' },
  ];

  const filtered = matches.filter(m => {
    if (filter === 'all') return true;
    if (filter === 'ready') return m.eligible && /Exceptional|Strong/.test(m.classification);
    if (filter === 'qualified') return m.eligible && m.classification === 'Good Match';
    if (filter === 'backup') return m.eligible && m.classification === 'Possible Match';
    if (filter === 'ineligible') return !m.eligible;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F6F8FB]">
      {/* Header */}
      <div className="zey-gradient-purple px-5 pt-5 pb-6 rounded-b-[28px]">
        <div className="flex items-center justify-between">
          <ZeypointLogo size={24} />
          <Link to="/facility/shifts" className="text-white/80 text-[12px] font-semibold">Back to shifts</Link>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center"><Sparkles className="w-5 h-5 text-white" /></div>
          <div>
            <h1 className="text-xl font-extrabold text-white">AI Candidate Matches</h1>
            <p className="text-white/70 text-[12px]">{shift ? `${shift.position} · ${shift.facility_name}` : 'Loading…'}</p>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 -mt-3">
        <div className="flex gap-2 overflow-x-auto zey-no-scrollbar pb-3">
          {filters.map(f => {
            const active = filter === f.id;
            return (
              <button key={f.id} onClick={() => setFilter(f.id)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-semibold border ${active ? 'bg-[#2E1A47] text-white border-[#2E1A47]' : 'bg-white text-gray-600 border-gray-200'}`}>
                {f.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-[#2E1A47]" /></div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-soft p-6 text-center mt-3">
            <p className="font-bold text-gray-900">No candidates in this category</p>
            <p className="text-[12px] text-gray-500 mt-1">Run matching or adjust filters to see more.</p>
          </div>
        ) : (
          <div className="space-y-3 pb-6">
            {filtered.map(m => <CandidateRow key={m.id} m={m} />)}
          </div>
        )}
      </div>
    </div>
  );
}

function CandidateRow({ m }) {
  const { label, color } = facilityLabel(m);
  const f = m.factors || {};
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-soft p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-[#2E1A47]/10 flex items-center justify-center text-[#2E1A47] font-bold">
            {(m.candidate_name || '?')[0]}
          </div>
          <div>
            <p className="font-bold text-gray-900">{m.candidate_name}</p>
            <p className="text-[12px] text-gray-500">{m.candidate_profession}</p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: color }}>{m.eligible ? `${m.score}%` : '—'}</span>
          <p className="text-[11px] font-semibold mt-1" style={{ color }}>{label}</p>
        </div>
      </div>

      {m.eligible ? (
        <div className="grid grid-cols-2 gap-2 mt-3 text-[12px]">
          <Metric icon={MapPin} text={f.distance?.detail || 'Distance n/a'} />
          <Metric icon={Award} text={f.experience?.detail || ''} />
          <Metric icon={ShieldCheck} text="License verified" ok />
          <Metric icon={Star} text={f.ratings?.detail || 'New'} />
          <Metric icon={Clock} text={f.availability?.detail || ''} />
          <Metric icon={Sparkles} text={f.skills?.detail || ''} />
          <Metric icon={ShieldCheck} text={f.reliability?.detail || 'New caregiver'} />
          <Metric icon={Star} text={f.favorites?.detail || 'Not in preferred pool'} />
        </div>
      ) : (
        <div className="mt-3 rounded-xl bg-red-50 p-3">
          <p className="text-[11px] font-bold text-red-600 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Not eligible</p>
          <ul className="mt-1 space-y-0.5">
            {(m.missing_requirements || []).map((r, i) => (
              <li key={i} className="text-[12px] text-red-700">• {r}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between">
        <span className="text-[11px] text-gray-400">Pay fit: {m.eligible ? (f.pay?.detail || '') : 'n/a'}</span>
        <Link to="/facility/applications" className="text-[12px] font-bold text-[#2E1A47] flex items-center gap-0.5">
          {m.eligible ? 'Book candidate' : 'View profile'} <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

function Metric({ icon: Icon, text, ok }) {
  return (
    <div className="flex items-center gap-1.5 text-gray-600">
      <Icon className={`w-3.5 h-3.5 ${ok ? 'text-[#159447]' : 'text-gray-400'}`} />
      <span className="truncate">{text}</span>
    </div>
  );
}