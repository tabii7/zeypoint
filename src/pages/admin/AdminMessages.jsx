import React, { useState, useEffect, useMemo } from 'react';
import { api } from '@/api/apiClient';
import { useToast } from '@/components/ui/use-toast';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import { Loader2, Search, MessageSquare, Send, X, ChevronRight, Building2, User } from 'lucide-react';

const STATUS_STYLE = {
  applied: 'bg-blue-100 text-blue-700',
  shortlisted: 'bg-amber-100 text-amber-700',
  assigned: 'bg-green-100 text-green-700',
  declined: 'bg-red-100 text-red-700',
  withdrawn: 'bg-gray-100 text-gray-500',
};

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

function buildLifecycle(app) {
  const msgs = [];
  if (app.applied_at) {
    msgs.push({ id: 'm1', sender: 'caregiver', body: `Applied for ${app.position || 'shift'}${app.shift_date ? ' on ' + new Date(app.shift_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}.`, time: timeAgo(app.applied_at) });
  }
  const map = {
    applied: `Thanks for applying! Your application for the ${app.position || ''} shift is being reviewed.`,
    shortlisted: `Your application for the ${app.position || ''} shift has been shortlisted. We'll confirm shortly.`,
    assigned: `You've been assigned to the ${app.position || ''} shift. Please arrive 10 minutes early.`,
    declined: `Thanks for your interest. This shift has been filled.`,
    withdrawn: `You withdrew your application for this shift.`,
  };
  if (map[app.application_status]) {
    msgs.push({ id: 'm2', sender: 'facility', body: map[app.application_status], time: 'Recently' });
  }
  return msgs;
}

export default function AdminMessages() {
  const { toast } = useToast();
  const [rows, setRows] = useState(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => { load(); }, []);
  async function load() {
    try { setRows(await api.entities.ShiftApplication.filter({}, '-applied_at', 200)); }
    catch { setRows([]); }
  }

  const filtered = useMemo(() => {
    if (!rows) return [];
    const q = query.toLowerCase();
    return rows.filter(r => {
      if (filter === 'active' && !['applied', 'shortlisted', 'assigned'].includes(r.application_status)) return false;
      if (filter === 'assigned' && r.application_status !== 'assigned') return false;
      if (filter === 'closed' && !['declined', 'withdrawn'].includes(r.application_status)) return false;
      if (!q) return true;
      return [r.facility_name, r.caregiver_name, r.position].some(v => (v || '').toLowerCase().includes(q));
    });
  }, [rows, query, filter]);

  const stats = useMemo(() => {
    if (!rows) return { total: 0, active: 0 };
    return {
      total: rows.length,
      active: rows.filter(r => ['applied', 'shortlisted', 'assigned'].includes(r.application_status)).length,
      assigned: rows.filter(r => r.application_status === 'assigned').length,
    };
  }, [rows]);

  async function sendNote() {
    if (!selected || !note.trim()) return;
    setSending(true);
    try {
      await api.entities.Notification.create({
        user_id: selected.caregiver_id || '',
        category: 'Messages',
        type: 'admin_message',
        title: `Message from ZEYPOINT re: ${selected.position || 'shift'}`,
        body: note.trim(),
        shift_id: selected.shift_id || undefined,
        facility_name: selected.facility_name || undefined,
      });
      toast({ title: 'Message sent to caregiver' });
      setNote('');
    } catch (e) {
      toast({ title: 'Failed to send', description: e.message, variant: 'destructive' });
    } finally { setSending(false); }
  }

  const lifecycle = selected ? buildLifecycle(selected) : [];

  return (
    <div>
      <AdminPageHeader title="Messages" subtitle={`${stats.total} platform threads · ${stats.active} active`}>
        <div className="hidden sm:flex items-center gap-2 text-xs text-gray-500">
          <span className="px-2 py-1 rounded-full bg-green-100 text-green-700 font-semibold">{stats.assigned || 0} assigned</span>
        </div>
      </AdminPageHeader>

      <div className="p-6 space-y-4">
        {/* Search + filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search by facility, caregiver, or position..."
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto zey-no-scrollbar">
            {[['all', 'All'], ['active', 'Active'], ['assigned', 'Assigned'], ['closed', 'Closed']].map(([k, label]) => (
              <button key={k} onClick={() => setFilter(k)}
                className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full ${filter === k ? 'bg-[#6366f1] text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Threads */}
        <div className="space-y-2">
          {!rows ? (
            <div className="text-center py-10 text-gray-400"><Loader2 className="w-5 h-5 animate-spin inline" /></div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 p-10 text-center">
              <MessageSquare className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No message threads found</p>
            </div>
          ) : filtered.map(r => (
            <button key={r.id} onClick={() => setSelected(r)}
              className="w-full text-left bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:border-[#6366f1] transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5 text-[#2E1A47]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 justify-between">
                    <p className="text-sm font-semibold text-gray-900 truncate">{r.facility_name || 'Unknown Facility'}</p>
                    <span className="text-[10px] text-gray-400 shrink-0">{timeAgo(r.applied_at || r.created_date)}</span>
                  </div>
                  <p className="text-xs text-gray-500 truncate mt-0.5">
                    <User className="w-3 h-3 inline -mt-0.5 mr-1" />{r.caregiver_name || 'Caregiver'} · {r.position || 'Shift'}
                  </p>
                </div>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${STATUS_STYLE[r.application_status] || 'bg-gray-100 text-gray-500'}`}>
                  {r.application_status}
                </span>
                <ChevronRight className="w-4 h-4 text-gray-300 shrink-0" />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setSelected(null)}>
          <div className="bg-white w-full max-w-md h-full shadow-xl flex flex-col animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div className="min-w-0">
                <p className="font-bold text-gray-900 truncate">{selected.facility_name || 'Conversation'}</p>
                <p className="text-xs text-gray-500 truncate">{selected.caregiver_name || 'Caregiver'} · {selected.position || 'Shift'}</p>
              </div>
              <button onClick={() => setSelected(null)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-gray-50">
              <div className="flex items-center justify-center">
                <span className="text-[10px] text-gray-400 bg-white px-3 py-1 rounded-full border border-gray-100">Conversation timeline</span>
              </div>
              {lifecycle.length === 0 ? (
                <p className="text-center text-sm text-gray-400 py-8">No messages in this thread.</p>
              ) : lifecycle.map(m => (
                <div key={m.id} className={`flex ${m.sender === 'caregiver' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm ${
                    m.sender === 'caregiver' ? 'bg-[#0288D1] text-white rounded-br-md' : 'bg-white text-gray-800 rounded-bl-md border border-gray-100 shadow-sm'
                  }`}>
                    {m.body}
                    <p className={`text-[9px] mt-1 ${m.sender === 'caregiver' ? 'text-white/60' : 'text-gray-400'}`}>{m.time}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-gray-100 p-4 space-y-2 bg-white">
              <label className="text-xs font-semibold text-gray-700">Send a message to this caregiver</label>
              <textarea
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="Type a message..."
                rows={3}
                className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm focus:outline-none resize-none border border-gray-100"
              />
              <button onClick={sendNote} disabled={!note.trim() || sending}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#6366f1] text-white text-sm font-bold rounded-xl disabled:opacity-50">
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Send Message
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}