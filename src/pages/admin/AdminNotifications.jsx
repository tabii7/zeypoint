import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Send, Bell, Megaphone } from 'lucide-react';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';

export default function AdminNotifications() {
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('System');
  const [sending, setSending] = useState(false);
  const [recent, setRecent] = useState(null);

  useEffect(() => { loadRecent(); }, []);
  async function loadRecent() {
    try { setRecent(await api.entities.Notification.list('-created_date', 25)); }
    catch { setRecent([]); }
  }

  async function broadcast(e) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSending(true);
    try {
      const caregivers = await api.entities.CaregiverProfile.list();
      if (!caregivers.length) {
        toast({ title: 'No caregivers', description: 'There are no recipients to notify yet.', variant: 'destructive' });
        return;
      }
      const records = caregivers.map(c => ({
        user_id: c.user_id || c.id,
        category,
        type: 'broadcast',
        title: title.trim(),
        body: body.trim(),
        read: false,
      }));
      await api.entities.Notification.bulkCreate(records);
      toast({ title: 'Notification sent', description: `Delivered to ${records.length} caregivers.` });
      setTitle(''); setBody('');
      loadRecent();
    } catch (err) {
      toast({ title: 'Send failed', description: err.message, variant: 'destructive' });
    } finally { setSending(false); }
  }

  return (
    <div>
      <AdminPageHeader title="Notifications" subtitle="Broadcast alerts to all caregivers" />
      <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-bold text-gray-900 text-sm mb-4 flex items-center gap-2"><Megaphone className="w-4 h-4 text-[#6366f1]" /> New Broadcast</h3>
          <form onSubmit={broadcast} className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-gray-700 mb-1 block">Title</label>
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Notification title" required
                className="w-full px-3 py-2 bg-gray-100 rounded-lg text-sm focus:outline-none" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-700 mb-1 block">Category</label>
              <select value={category} onChange={e => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-gray-100 rounded-lg text-sm focus:outline-none">
                <option>System</option><option>Shifts</option><option>Payments</option><option>Messages</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-700 mb-1 block">Message</label>
              <textarea value={body} onChange={e => setBody(e.target.value)} rows={4} required placeholder="Write your message..."
                className="w-full px-3 py-2 bg-gray-100 rounded-lg text-sm focus:outline-none resize-none" />
            </div>
            <button type="submit" disabled={sending || !title.trim() || !body.trim()}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#6366f1] text-white text-sm font-bold rounded-lg disabled:opacity-60">
              {sending ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</> : <><Send className="w-4 h-4" /> Broadcast</>}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-2"><Bell className="w-4 h-4 text-[#0288D1]" /> Recent Notifications</h3>
          {!recent ? (
            <div className="text-center py-8 text-gray-400"><Loader2 className="w-5 h-5 animate-spin inline" /></div>
          ) : recent.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No notifications sent yet</p>
          ) : (
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto zey-no-scrollbar">
              {recent.map(n => (
                <div key={n.id} className="border border-gray-100 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600">{n.category}</span>
                    <span className="text-[10px] text-gray-400">
                      {n.created_date ? new Date(n.created_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-gray-900">{n.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}