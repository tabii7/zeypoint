import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { Search, MapPin, Clock, Heart, SlidersHorizontal, ChevronRight, Bell, Calendar, Check, Loader2, ChevronDown, ChevronLeft, ChevronRight as ChevronR, Zap, UserPlus, ShieldCheck } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
import DirectionsButton from '@/components/zeypoint/DirectionsButton';

const QUICK_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'instant', label: '⚡ Instant' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'pay', label: 'Highest pay' },
  { id: 'near', label: 'Near me' },
];

export default function FindShifts() {
  const [shifts, setShifts] = useState([]);
  const [myApps, setMyApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('available');
  const [today] = useState(new Date());
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [appliedIds, setAppliedIds] = useState(new Set());
  const [expandedId, setExpandedId] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [quickFilter, setQuickFilter] = useState('all');
  const [prompt, setPrompt] = useState(null);
  const autoShownRef = useRef(false);
  const [cityFilter, setCityFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [monthAnchor, setMonthAnchor] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const navigate = useNavigate();

  useEffect(() => {
    api.entities.Shift.list('-date', 100)
      .then(list => setShifts((list || []).filter(s => s.status === 'published')))
      .catch(() => setShifts(DEMO_SHIFTS))
      .finally(() => setLoading(false));

    api.auth.me().then(me => {
      setUser(me);
      if (me?.id) {
        api.entities.CaregiverProfile.filter({ user_id: me.id }).then(p => setProfile(p?.[0] || null)).catch(() => {});
        api.entities.ShiftApplication.filter({ caregiver_id: me.id }).then(apps => {
          setMyApps(apps || []);
          setAppliedIds(new Set((apps || []).map(a => a.shift_id)));
        }).catch(() => {});
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (user && profile && profile.verification_status !== 'verified' && !autoShownRef.current) {
      autoShownRef.current = true;
      setPrompt({ type: 'credentialing' });
    }
  }, [user, profile]);

  async function applyToShift(shift) {
    if (!user?.id) { setPrompt({ type: 'register', shift }); return; }
    if (appliedIds.has(shift.id)) return;
    if (!profile || profile.verification_status !== 'verified') { setPrompt({ type: 'credentialing', shift }); return; }
    try {
      await api.entities.ShiftApplication.create({
        shift_id: shift.id,
        caregiver_id: user.id,
        caregiver_name: profile ? `${profile.first_name} ${profile.last_name}` : (user.full_name || 'You'),
        caregiver_profession: profile?.profession || '',
        facility_id: shift.facility_id || '',
        facility_name: shift.facility_name,
        position: shift.position,
        shift_date: shift.date,
        applied_at: new Date().toISOString(),
        application_status: shift.instant_claim ? 'assigned' : 'applied',
      });
      setAppliedIds(prev => new Set(prev).add(shift.id));
      setMyApps(prev => [...prev, { shift_id: shift.id, shift_date: shift.date, facility_name: shift.facility_name, position: shift.position, application_status: shift.instant_claim ? 'assigned' : 'applied' }]);
    } catch (e) {}
  }

  const cities = ['All', ...Array.from(new Set(shifts.map(s => s.city).filter(Boolean)))];
  const facilityTypes = ['All', ...Array.from(new Set(shifts.map(s => s.facility_type).filter(Boolean)))];

  const selectedKey = toKey(selectedDate);

  const dateSet = useMemo(() => {
    if (activeTab === 'mine') return new Set(myApps.map(a => a.shift_date).filter(Boolean));
    return new Set(shifts.map(s => s.date).filter(Boolean));
  }, [activeTab, shifts, myApps]);

  const todayKey = toKey(today);
  const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay());
  const weekKeys = new Set([...Array(7)].map((_, i) => { const d = new Date(weekStart); d.setDate(d.getDate() + i); return toKey(d); }));
  const estPay = (s) => s.worker_estimated_pay || Math.round((s.hourly_rate || 0) * (s.duration_hours || 8) * 0.88);
  const availableList = shifts
    .filter(s => {
      const matchesQuery = !query ||
        s.facility_name?.toLowerCase().includes(query.toLowerCase()) ||
        s.position?.toLowerCase().includes(query.toLowerCase()) ||
        s.city?.toLowerCase().includes(query.toLowerCase());
      const matchesCity = cityFilter === 'All' || s.city === cityFilter;
      const matchesType = typeFilter === 'All' || s.facility_type === typeFilter;
      const matchesQuick =
        quickFilter === 'all' ? true :
        quickFilter === 'instant' ? !!s.instant_claim :
        quickFilter === 'today' ? s.date === todayKey :
        quickFilter === 'week' ? weekKeys.has(s.date) : true;
      return matchesQuery && matchesCity && matchesType && matchesQuick;
    })
    .sort((a, b) => {
      if (quickFilter === 'pay') return estPay(b) - estPay(a);
      if (quickFilter === 'near') return (a.distance_miles ?? 9999) - (b.distance_miles ?? 9999);
      return 0;
    });

  const mineList = myApps
    .filter(a => a.shift_date === selectedKey)
    .filter(a => !query || (a.facility_name?.toLowerCase().includes(query.toLowerCase()) || a.position?.toLowerCase().includes(query.toLowerCase())))
    .map(a => ({ ...shifts.find(s => s.id === a.shift_id), application_status: a.application_status, shift_id: a.shift_id }))
    .filter(s => s.facility_name);

  const display = activeTab === 'available' ? availableList : mineList;

  const activeFilterCount = (cityFilter !== 'All' ? 1 : 0) + (typeFilter !== 'All' ? 1 : 0);
  const calendar = buildCalendar(monthAnchor);
  const isTodaySel = toKey(selectedDate) === toKey(today);
  const dateLabel = isTodaySel
    ? `Today, ${formatDateLabel(selectedDate)}`
    : selectedDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  function prevMonth() { setMonthAnchor(d => new Date(d.getFullYear(), d.getMonth() - 1, 1)); }
  function nextMonth() { setMonthAnchor(d => new Date(d.getFullYear(), d.getMonth() + 1, 1)); }
  function jumpToday() { setMonthAnchor(new Date()); setSelectedDate(new Date()); }

  return (
    <div className="flex flex-col bg-white min-h-screen">
      {/* Orange header */}
      <div className="bg-[#0288D1] px-4 pt-2.5 pb-3">
        <div className="flex items-center justify-between mb-2">
          <ZeypointLogo variant="compact" tone="light" size={30} to="/app" />
          <div className="flex items-center gap-4">
            <button onClick={() => setShowFilters(v => !v)} className="flex flex-col items-center relative">
              <SlidersHorizontal className="w-5 h-5 text-white" />
              {activeFilterCount > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-white text-[#0288D1] rounded-full text-[9px] font-bold flex items-center justify-center">{activeFilterCount}</span>}
              <span className="text-white/80 text-[9px] mt-0.5">Filters</span>
            </button>
            <Link to="/app/messages" className="flex flex-col items-center relative">
              <Bell className="w-5 h-5 text-white" />
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-white text-[#0288D1] rounded-full text-[9px] font-bold flex items-center justify-center">3</span>
              <span className="text-white/80 text-[9px] mt-0.5">Messages</span>
            </Link>
          </div>
        </div>

        {/* Search bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by facility, position, or city..."
            className="w-full pl-9 pr-4 py-2.5 bg-white rounded-xl text-sm focus:outline-none text-gray-700"
          />
        </div>

        {/* Quick filters */}
        <div className="flex gap-2 overflow-x-auto zey-no-scrollbar mt-3 pb-1">
          {QUICK_FILTERS.map(q => (
            <button key={q.id} onClick={() => setQuickFilter(q.id)} className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${quickFilter === q.id ? 'bg-white text-[#0288D1]' : 'bg-white/20 text-white'}`}>{q.label}</button>
          ))}
        </div>

        {/* Filter panel */}
        {showFilters && (
          <div className="bg-white rounded-xl p-3 mt-3 space-y-3 shadow-lg">
            <div>
              <p className="text-[10px] font-bold text-[#2E1A47] mb-1.5">CITY</p>
              <div className="flex gap-2 overflow-x-auto zey-no-scrollbar pb-1">
                {cities.map(c => (
                  <button key={c} onClick={() => setCityFilter(c)} className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${cityFilter === c ? 'bg-[#2E1A47] text-white' : 'bg-gray-100 text-gray-600'}`}>{c}</button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#2E1A47] mb-1.5">FACILITY TYPE</p>
              <div className="flex gap-2 overflow-x-auto zey-no-scrollbar pb-1">
                {facilityTypes.map(t => (
                  <button key={t} onClick={() => setTypeFilter(t)} className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${typeFilter === t ? 'bg-[#0288D1] text-white' : 'bg-gray-100 text-gray-600'}`}>{t}</button>
                ))}
              </div>
            </div>
            {activeFilterCount > 0 && (
              <button onClick={() => { setCityFilter('All'); setTypeFilter('All'); }} className="text-xs font-semibold text-[#0288D1]">Clear all filters</button>
            )}
          </div>
        )}
      </div>

      {/* Calendar */}
      {/* Shift list */}
      <div className="flex-1 px-4 pt-3 pb-6">
        {loading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />)}
          </div>
        ) : availableList.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-3xl mb-1">🔍</p>
            <p className="text-sm font-semibold text-gray-700">No shifts found</p>
            <p className="text-xs text-gray-400 mt-1">Try adjusting your search or filters.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {availableList.map(s => (
              <ShiftCard
                key={s.id}
                shift={s}
                applied={appliedIds.has(s.id)}
                expanded={expandedId === s.id}
                onToggle={() => setExpandedId(prev => prev === s.id ? null : s.id)}
                onApply={() => applyToShift(s)}
              />
            ))}
          </div>
        )}
      </div>

      {prompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl">
            {prompt.type === 'register' ? (
              <>
                <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center mb-3"><UserPlus className="w-6 h-6 text-[#0288D1]" /></div>
                <h3 className="text-lg font-bold text-gray-900">Create an account to apply</h3>
                <p className="text-sm text-gray-500 mt-1">Browse freely — you'll need a verified account to apply. It takes about 2 minutes: email, password, then verify your email.</p>
                <div className="mt-4 space-y-2">
                  <button onClick={() => navigate('/login')} className="w-full h-11 rounded-xl font-bold text-white bg-[#0288D1]">Create account</button>
                  <button onClick={() => navigate('/login')} className="w-full h-11 rounded-xl font-bold text-[#0288D1] border border-[#0288D1] bg-white">I already have an account</button>
                  <button onClick={() => setPrompt(null)} className="w-full h-11 text-gray-500 text-sm">Keep browsing</button>
                </div>
              </>
            ) : (
              <>
                <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center mb-3"><ShieldCheck className="w-6 h-6 text-amber-500" /></div>
                <h3 className="text-lg font-bold text-gray-900">Finish credentialing to apply</h3>
                <p className="text-sm text-gray-500 mt-1">You're registered! Complete these steps and wait for admin verification before you can apply:</p>
                <div className="mt-3 space-y-2">
                  <Link to="/onboarding" onClick={() => setPrompt(null)} className="flex items-center justify-between rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-700"><span>Complete your profile</span><ChevronRight className="w-4 h-4 text-gray-400" /></Link>
                  <Link to="/app/profile/documents" onClick={() => setPrompt(null)} className="flex items-center justify-between rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-700"><span>Upload license & certifications</span><ChevronRight className="w-4 h-4 text-gray-400" /></Link>
                  <Link to="/app/profile/documents" onClick={() => setPrompt(null)} className="flex items-center justify-between rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-700"><span>Upload photo ID</span><ChevronRight className="w-4 h-4 text-gray-400" /></Link>
                </div>
                <p className="text-[11px] text-gray-400 mt-3">You'll get an automatic update here once your documents are verified — then you can apply.</p>
                <button onClick={() => setPrompt(null)} className="w-full h-11 mt-3 text-gray-500 text-sm">Got it</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ShiftCard({ shift, applied, expanded, onToggle, onApply }) {
  const [liked, setLiked] = useState(false);
  const [applying, setApplying] = useState(false);
  const net = shift.worker_estimated_pay || Math.round(shift.hourly_rate * (shift.duration_hours || 8) * 0.88);
  const professionColors = { CNA: '#2E1A47', LPN: '#0288D1', RN: '#2E1A47', PCA: '#159447', CMA: '#29B6F6' };
  const bgColor = professionColors[shift.position] || '#2E1A47';

  async function handleApply() {
    setApplying(true);
    await onApply();
    setApplying(false);
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
      <button onClick={onToggle} className="w-full flex items-center gap-3 p-4 text-left">
        <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
          <svg className="w-6 h-6 text-[#2E1A47]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <p className="font-bold text-sm text-gray-900 truncate">{shift.facility_name}</p>
            <span className="text-[10px] font-bold text-white px-2 py-0.5 rounded-full ml-2 shrink-0" style={{ backgroundColor: bgColor }}>{shift.position}</span>
            {shift.instant_claim && <span className="text-[10px] font-bold text-white px-2 py-0.5 rounded-full ml-1 shrink-0 bg-[#159447]">⚡ Instant</span>}
          </div>
          <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
            <MapPin className="w-3 h-3" /> {shift.city || 'Atlanta'}, {shift.state || 'GA'}{shift.distance_miles ? ` · ${shift.distance_miles} mi` : ''}
          </div>
          <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
            <Clock className="w-3 h-3" /> {shift.start_time} - {shift.end_time} ({shift.duration_hours || 8}h)
          </div>
          <p className="text-xs text-[#0288D1] font-bold mt-0.5">💰 ${net} / shift net</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span onClick={e => { e.stopPropagation(); e.preventDefault(); setLiked(!liked); }} className="p-1">
            <Heart className={`w-5 h-5 ${liked ? 'fill-[#0288D1] text-[#0288D1]' : 'text-gray-300'}`} />
          </span>
          <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 border-t border-gray-100 pt-3">
          <div className="grid grid-cols-2 gap-2 text-xs mb-3">
            <div className="flex items-center gap-1.5 text-gray-600"><Calendar className="w-3.5 h-3.5 text-[#2E1A47]" /> {shift.date || 'Date TBD'}</div>
            <div className="flex items-center gap-1.5 text-gray-600"><Clock className="w-3.5 h-3.5 text-[#2E1A47]" /> {shift.start_time}–{shift.end_time}</div>
            <div className="flex items-center gap-1.5 text-[#0288D1] font-bold">💰 ${shift.hourly_rate}/hr</div>
            <div className="flex items-center gap-1.5 text-gray-600">👤 {shift.filled || 0}/{shift.openings || 1} filled</div>
          </div>

          <div className="mb-3">
            <DirectionsButton address={`${shift.facility_name}, ${shift.city || 'Atlanta'}, ${shift.state || 'GA'}`} className="w-full flex items-center justify-center gap-1.5 py-2 border border-[#2E1A47] text-[#2E1A47] text-xs font-bold rounded-xl" label="Get Directions" />
          </div>

          {shift.requirements && shift.requirements.length > 0 && (
            <div className="mb-3">
              <p className="text-[10px] font-bold text-[#2E1A47] mb-1">REQUIREMENTS</p>
              <div className="flex flex-wrap gap-1">
                {shift.requirements.slice(0, 4).map(r => (
                  <span key={r} className="text-[10px] bg-purple-50 text-[#2E1A47] px-2 py-0.5 rounded-full">{r}</span>
                ))}
              </div>
            </div>
          )}

          {shift.responsibilities && (
            <p className="text-xs text-gray-500 mb-3 line-clamp-2">{shift.responsibilities}</p>
          )}

          <div className="flex gap-2">
            <Link to={`/app/shifts/${shift.id}`} onClick={e => e.stopPropagation()} className="flex-1 text-center py-2.5 border border-[#2E1A47] text-[#2E1A47] text-xs font-bold rounded-xl">
              View Details
            </Link>
            {applied ? (
              <div className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-green-50 text-[#159447] text-xs font-bold rounded-xl">
                <Check className="w-3.5 h-3.5" /> Applied
              </div>
            ) : (
              <button onClick={handleApply} disabled={applying} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-[#0288D1] text-white text-xs font-bold rounded-xl disabled:opacity-60">
                {applying ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Applying…</> : (shift.instant_claim ? <><Zap className="w-3.5 h-3.5" /> Instant Claim</> : "I'm Interested")}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function MyScheduleCard({ shift }) {
  const status = shift.application_status || 'applied';
  const statusStyle =
    status === 'assigned' ? 'bg-green-100 text-[#159447]' :
    status === 'shortlisted' ? 'bg-amber-100 text-amber-700' :
    'bg-purple-100 text-[#2E1A47]';
  const statusLabel = status === 'assigned' ? 'Assigned' : status === 'shortlisted' ? 'Shortlisted' : 'Applied';
  return (
    <Link to={`/app/shifts/${shift.shift_id}`} className="block bg-white border border-gray-200 rounded-2xl shadow-sm p-4 active:bg-gray-50">
      <div className="flex items-center justify-between">
        <p className="font-bold text-sm text-gray-900 truncate">{shift.facility_name}</p>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ml-2 shrink-0 ${statusStyle}`}>{statusLabel}</span>
      </div>
      <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {shift.city || '—'}</span>
        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {shift.start_time || '—'} - {shift.end_time || '—'}</span>
      </div>
      <div className="flex items-center gap-2 mt-2">
        <span className="text-[10px] font-bold text-white px-2 py-0.5 rounded-full" style={{ backgroundColor: '#2E1A47' }}>{shift.position}</span>
        {shift.hourly_rate && <span className="text-xs text-[#0288D1] font-bold">${shift.hourly_rate}/hr</span>}
      </div>
    </Link>
  );
}

function buildCalendar(monthAnchor) {
  const year = monthAnchor.getFullYear();
  const month = monthAnchor.getMonth();
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const rows = Math.ceil((first.getDay() + daysInMonth) / 7);
  const matrix = [];
  const d = new Date(start);
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < 7; c++) { row.push(new Date(d)); d.setDate(d.getDate() + 1); }
    matrix.push(row);
  }
  return matrix;
}

function toKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateLabel(d) {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const DEMO_SHIFTS = [
  { id: 'd1', facility_name: 'Sunrise Home Care', city: 'Atlanta', state: 'GA', position: 'CNA', start_time: '7:00 AM', end_time: '3:00 PM', duration_hours: 8, hourly_rate: 22.5, worker_estimated_pay: 180, status: 'published', date: '2026-07-20', facility_type: 'Assisted Living' },
  { id: 'd2', facility_name: 'Bright Path Care', city: 'Decatur', state: 'GA', position: 'CNA', start_time: '8:00 AM', end_time: '4:00 PM', duration_hours: 8, hourly_rate: 20, worker_estimated_pay: 160, status: 'published', date: '2026-07-21', facility_type: 'Skilled Nursing' },
  { id: 'd3', facility_name: 'Harmony Living', city: 'Sandy Springs', state: 'GA', position: 'RN', start_time: '3:00 PM', end_time: '11:00 PM', duration_hours: 8, hourly_rate: 22, worker_estimated_pay: 176, status: 'published', date: '2026-07-22', facility_type: 'Memory Care' },
  { id: 'd4', facility_name: 'Golden Years Care', city: 'Marietta', state: 'GA', position: 'LPN', start_time: '8:00 AM', end_time: '5:00 PM', duration_hours: 9, hourly_rate: 22.2, worker_estimated_pay: 200, status: 'published', date: '2026-07-23', facility_type: 'Rehabilitation' },
];