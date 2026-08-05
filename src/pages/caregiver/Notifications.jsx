import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { ArrowLeft, Bell, MessageCircle, Calendar, DollarSign, Shield, Check, AlertTriangle } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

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

export default function Notifications() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('All');
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.entities.ShiftApplication.filter({}, '-applied_at', 20).catch(() => []),
      api.entities.Timesheet.filter({}, '-shift_date', 20).catch(() => []),
      api.auth.me().catch(() => null),
    ]).then(async ([apps, timesheets, me]) => {
      const notes = [];

      // New-shift alerts (Notification entity), scoped to this caregiver
      let shiftAlerts = [];
      if (me?.id) {
        shiftAlerts = await api.entities.Notification.filter({ user_id: me.id }, '-created_date', 30).catch(() => []);
      }
      (shiftAlerts || []).forEach(n => {
        notes.push({
          id: `notif-${n.id}`,
          category: n.category || 'Shifts',
          title: n.title || 'New Shift',
          body: n.body || '',
          time: timeAgo(n.created_date),
          unread: !n.read,
          bg: 'bg-blue-100',
          sortDate: n.created_date || new Date().toISOString(),
          shiftId: n.shift_id,
        });
      });

      // From applications
      (apps || []).forEach(a => {
        if (a.application_status === 'assigned') {
          notes.push({
            id: `app-assigned-${a.id}`,
            category: 'Shifts',
            title: 'Shift Assignment',
            body: `You have been assigned to ${a.facility_name} for ${a.position} on ${a.shift_date || 'an upcoming date'}.`,
            time: timeAgo(a.reviewed_at || a.applied_at),
            unread: true,
            bg: 'bg-purple-100',
            sortDate: a.reviewed_at || a.applied_at || new Date().toISOString(),
          });
        } else if (a.application_status === 'declined') {
          notes.push({
            id: `app-declined-${a.id}`,
            category: 'Shifts',
            title: 'Application Update',
            body: `Your application for ${a.facility_name} (${a.position}) was not selected this time. Keep applying!`,
            time: timeAgo(a.reviewed_at),
            unread: false,
            bg: 'bg-blue-100',
            sortDate: a.reviewed_at || a.applied_at || new Date().toISOString(),
          });
        } else if (a.application_status === 'shortlisted') {
          notes.push({
            id: `app-shortlisted-${a.id}`,
            category: 'Shifts',
            title: 'Application Shortlisted',
            body: `Your application for ${a.facility_name} (${a.position}) has been shortlisted!`,
            time: timeAgo(a.reviewed_at),
            unread: true,
            bg: 'bg-purple-100',
            sortDate: a.reviewed_at || a.applied_at || new Date().toISOString(),
          });
        }
      });

      // From timesheets
      (timesheets || []).forEach(t => {
        if (t.status === 'approved') {
          notes.push({
            id: `ts-approved-${t.id}`,
            category: 'Payments',
            title: 'Payment Processed',
            body: `Your payout of $${(t.net_pay || 0).toFixed(0)} from ${t.facility_name} has been approved and processed.`,
            time: timeAgo(t.facility_confirmed_at || t.clock_out_time),
            unread: true,
            bg: 'bg-green-100',
            sortDate: t.facility_confirmed_at || t.clock_out_time || new Date().toISOString(),
          });
        } else if (t.status === 'completed') {
          notes.push({
            id: `ts-completed-${t.id}`,
            category: 'Shifts',
            title: 'Timesheet Submitted',
            body: `Your timesheet for ${t.facility_name} (${(t.hours_worked || 0).toFixed(1)}h) has been submitted for facility review.`,
            time: timeAgo(t.clock_out_time),
            unread: false,
            bg: 'bg-purple-100',
            sortDate: t.clock_out_time || new Date().toISOString(),
          });
        } else if (t.status === 'disputed') {
          notes.push({
            id: `ts-disputed-${t.id}`,
            category: 'Payments',
            title: 'Timesheet Disputed',
            body: `${t.facility_name} has disputed your timesheet. ${t.notes || 'Please review and contact support.'}`,
            time: timeAgo(t.clock_out_time),
            unread: true,
            bg: 'bg-red-100',
            sortDate: t.clock_out_time || new Date().toISOString(),
          });
        }
      });

      notes.sort((a, b) => new Date(b.sortDate).getTime() - new Date(a.sortDate).getTime());
      setNotifications(notes);
    }).finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'All' ? notifications : notifications.filter(n => n.category === filter);

  return (
    <div className="bg-white min-h-screen pb-24">
      <div className="bg-[#0288D1] px-4 pt-4 pb-4">
        <div className="flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <ZeypointLogo to="/app" size={26} />
          <button className="text-white text-xs font-semibold px-3 py-2 bg-white/20 rounded-lg">Mark all read</button>
        </div>
      </div>

      <div className="px-4 pt-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Notifications</h1>
        <p className="text-sm text-gray-500 mb-4">Stay updated on your shifts, messages, and payments.</p>

        {/* Filter chips */}
        <div className="flex gap-2 mb-4 overflow-x-auto zey-no-scrollbar">
          {['All', 'Shifts', 'Messages', 'Payments'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${filter === f ? 'bg-[#2E1A47] text-white' : 'bg-gray-100 text-gray-500'}`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-16 bg-gray-100 rounded-2xl animate-pulse" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-3xl mb-2">🔔</p>
            <p className="text-sm font-semibold text-gray-700">No notifications</p>
            <p className="text-xs text-gray-400 mt-1">You'll see updates about your shifts, messages, and payments here.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(n => (
              <div
                key={n.id}
                onClick={() => { if (n.shiftId) navigate(`/app/shifts/${n.shiftId}`); }}
                className={`flex items-start gap-3 p-3.5 rounded-2xl border ${n.unread ? 'bg-purple-50/50 border-purple-100' : 'bg-white border-gray-100'} ${n.shiftId ? 'cursor-pointer hover:bg-purple-50' : ''}`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${n.bg}`}>
                  <IconFor category={n.category} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-gray-900">{n.title}</p>
                    {n.unread && <span className="w-2 h-2 bg-[#0288D1] rounded-full shrink-0" />}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{n.body}</p>
                  <p className="text-[10px] text-gray-400 mt-1">{n.time}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 bg-purple-50 rounded-2xl p-4 mt-4">
          <Shield className="w-5 h-5 text-[#2E1A47] shrink-0" />
          <div>
            <p className="text-sm font-bold text-[#2E1A47]">Privacy Protected</p>
            <p className="text-xs text-gray-500">Your notifications are private and secure.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function IconFor({ category }) {
  const icons = {
    Shifts: <Calendar className="w-5 h-5 text-[#2E1A47]" />,
    Messages: <MessageCircle className="w-5 h-5 text-[#0288D1]" />,
    Payments: <DollarSign className="w-5 h-5 text-[#159447]" />,
  };
  return icons[category] || <Bell className="w-5 h-5 text-gray-500" />;
}