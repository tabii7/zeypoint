import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { Search, Bell, ChevronRight, Edit } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

const TABS = ['All Messages', 'Facilities', 'Coordinators', 'Support'];

function statusPreview(status) {
  switch (status) {
    case 'assigned': return 'You have been assigned to a shift. Tap to view details.';
    case 'shortlisted': return 'Your application has been shortlisted. Stay tuned!';
    case 'applied': return 'Your application has been submitted and is being reviewed.';
    case 'declined': return 'Unfortunately, your application was not selected for this shift.';
    case 'withdrawn': return 'You withdrew your application for this shift.';
    default: return 'Application status updated.';
  }
}

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const hrs = Math.floor(diff / 3600000);
  if (hrs < 1) return 'Just now';
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function Messages() {
  const [tab, setTab] = useState('All Messages');
  const [query, setQuery] = useState('');
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.entities.ShiftApplication.filter({}, '-applied_at', 30)
      .then(apps => {
        // Group by facility_name to create threads
        const byFacility = {};
        (apps || []).forEach(a => {
          const key = a.facility_name || 'Unknown Facility';
          if (!byFacility[key] || new Date(a.applied_at || 0) > new Date(byFacility[key].applied_at || 0)) {
            byFacility[key] = a;
          }
        });
        const t = Object.entries(byFacility).map(([name, a], i) => ({
          id: a.id,
          name,
          preview: statusPreview(a.application_status),
          time: timeAgo(a.applied_at),
          unread: ['assigned', 'shortlisted'].includes(a.application_status) ? 1 : null,
          emoji: '🏠',
          bg: 'bg-purple-100',
          category: 'Facilities',
        }));
        setThreads(t);
      })
      .catch(() => setThreads([]))
      .finally(() => setLoading(false));
  }, []);

  const tabFiltered = tab === 'All Messages' ? threads : threads.filter(t => t.category === tab);
  const filtered = tabFiltered.filter(t =>
    !query || t.name.toLowerCase().includes(query.toLowerCase()) || t.preview.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="flex flex-col bg-white min-h-screen">
      {/* Orange header */}
      <div className="bg-[#0288D1] px-4 pt-4 pb-4">
        <div className="flex items-center justify-between">
          <ZeypointLogo to="/app" size={26} />
          <div className="flex items-center gap-4">
            <Link to="/app/notifications" className="flex flex-col items-center relative">
              <Bell className="w-5 h-5 text-white" />
              <span className="text-white/80 text-[9px] mt-0.5">Alerts</span>
            </Link>
            <div className="flex flex-col items-center">
              <Edit className="w-5 h-5 text-white" />
              <span className="text-white/80 text-[9px] mt-0.5">Compose</span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 pt-4">
        <div className="flex items-start justify-between mb-1">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
            <p className="text-sm text-gray-500">Communicate with facilities, coordinators, and support.</p>
          </div>
          <div className="flex gap-2">
            <div className="w-12 h-12 opacity-50">💬</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-3 mb-3 overflow-x-auto zey-no-scrollbar">
          {TABS.map(t => {
            const count = t === 'All Messages' ? threads.filter(x => x.unread).length : threads.filter(x => x.category === t && x.unread).length;
            return (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`shrink-0 px-3 py-2 rounded-full text-xs font-semibold transition-colors ${tab === t ? 'bg-[#2E1A47] text-white' : 'bg-gray-100 text-gray-500'}`}
              >
                {t}{count > 0 ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search messages..."
            className="w-full pl-9 pr-4 py-2.5 bg-gray-100 rounded-xl text-sm focus:outline-none text-gray-700"
          />
        </div>

        {/* Thread list */}
        {loading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 mb-4">
            <p className="text-3xl mb-2">💬</p>
            <p className="text-sm font-semibold text-gray-700">No messages yet</p>
            <p className="text-xs text-gray-400 mt-1">Messages from facilities will appear here after you apply for shifts.</p>
            <Link to="/app/shifts" className="inline-block mt-3 px-4 py-2 bg-[#0288D1] text-white text-xs font-bold rounded-xl">Find Shifts</Link>
          </div>
        ) : (
          <>
            <div className="space-y-0 divide-y divide-gray-100">
              {filtered.map(t => (
                <Link key={t.id} to={`/app/messages/${t.id}`} className="w-full flex items-center gap-3 py-4 text-left">
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 text-lg ${t.bg}`}>
                    {t.emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1 justify-between">
                      <p className="text-sm font-semibold text-gray-900 truncate">{t.name}</p>
                      <span className="text-[10px] text-gray-400 shrink-0">{t.time}</span>
                    </div>
                    <p className="text-xs text-gray-500 truncate mt-0.5">{t.preview}</p>
                  </div>
                  {t.unread ? (
                    <span className="w-6 h-6 bg-[#0288D1] rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0">{t.unread}</span>
                  ) : (
                    <ChevronRight className="w-4 h-4 text-gray-300 shrink-0" />
                  )}
                </Link>
              ))}
            </div>
            <div className="flex items-center justify-between bg-purple-50 rounded-2xl p-4 mb-4 mt-4">
              <div className="flex items-start gap-3">
                <span className="text-xl">🔒</span>
                <div>
                  <p className="text-sm font-bold text-[#2E1A47]">Stay Connected, Stay Informed</p>
                  <p className="text-xs text-gray-500">Enable push notifications so you never miss an important message.</p>
                </div>
              </div>
              <Link to="/app/profile/help" className="shrink-0 ml-2 px-3 py-2 border border-[#2E1A47] text-[#2E1A47] text-xs font-semibold rounded-xl">Settings</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}