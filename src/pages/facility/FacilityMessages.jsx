import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, inputClass } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { MessageSquare, Send } from 'lucide-react';

export default function FacilityMessages() {
  const { toast } = useToast();
  const { facility, user } = useFacility();
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(null);
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const [newSubject, setNewSubject] = useState('');

  const load = async () => {
    try {
      const all = await api.entities.MessageThread.filter({}, '-last_message_at').catch(() => []);
      setThreads((all || []).filter((t) => Array.isArray(t.participant_ids) && t.participant_ids.includes(user?.id)));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { if (user) load(); }, [user]);

  const openThread = async (t) => {
    setOpen(t);
    const msgs = await api.entities.Message.filter({ thread_id: t.id }, 'sent_at').catch(() => []);
    setMessages(msgs || []);
  };

  const send = async () => {
    if (!body.trim() || !open) return;
    try {
      const m = await api.entities.Message.create({ thread_id: open.id, sender_id: user.id, sender_name: facility?.display_name || 'Facility', sender_role: 'facility', body, sent_at: new Date().toISOString(), read_by: [user.id] });
      setMessages((p) => [...p, m]);
      await api.entities.MessageThread.update(open.id, { last_message_at: new Date().toISOString(), last_message_preview: body.slice(0, 60), last_sender_id: user.id });
      setBody('');
    } catch (e) {
      toast({ title: 'Could not send', description: e.message, variant: 'destructive' });
    }
  };

  const startThread = async () => {
    if (!newSubject.trim()) return;
    try {
      const t = await api.entities.MessageThread.create({ subject: newSubject, related_type: 'general', participant_ids: [user.id], participant_names: [facility?.display_name || 'Facility'], last_message_at: new Date().toISOString() });
      setNewSubject('');
      await load();
      openThread(t);
    } catch (e) {
      toast({ title: 'Could not start thread', description: e.message, variant: 'destructive' });
    }
  };

  if (loading) return <Page><LoadingState label="Loading messages…" /></Page>;

  return (
    <Page max="max-w-5xl">
      <PageHeader title="Messages" subtitle="Shift-related and support conversations." />
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="sm:col-span-1 space-y-2">
          <div className="flex gap-2">
            <input value={newSubject} onChange={(e) => setNewSubject(e.target.value)} placeholder="New conversation…" className={inputClass} />
            <button onClick={startThread} className="px-3 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold shrink-0">Start</button>
          </div>
          {threads.length === 0 ? <p className="text-xs text-[#667085] py-4">No threads yet.</p> : threads.map((t) => (
            <button key={t.id} onClick={() => openThread(t)} className={`w-full text-left p-3 rounded-xl border ${open?.id === t.id ? 'bg-[#2E1A47]/10 border-[#2E1A47]' : 'bg-white border-[#E6E8EF]'}`}>
              <p className="font-semibold text-sm text-[#172033] truncate">{t.subject}</p>
              <p className="text-xs text-[#667085] truncate">{t.last_message_preview || 'No messages'}</p>
            </button>
          ))}
        </div>
        <div className="sm:col-span-2">
          {!open ? (
            <EmptyState icon={MessageSquare} title="Select a conversation" message="Choose a thread or start a new one." />
          ) : (
            <Card>
              <p className="font-bold text-[#172033] mb-3">{open.subject}</p>
              <div className="space-y-2 mb-4 max-h-[400px] overflow-y-auto zey-no-scrollbar">
                {messages.length === 0 ? <p className="text-sm text-[#667085] py-6 text-center">No messages yet.</p> : messages.map((m) => (
                  <div key={m.id} className={`max-w-[80%] p-2.5 rounded-xl text-sm ${m.sender_id === user.id ? 'bg-[#2E1A47] text-white ml-auto' : 'bg-[#F7F5FB] text-[#172033]'}`}>
                    <p className="text-[10px] opacity-70 mb-0.5">{m.sender_name} · {m.sent_at ? new Date(m.sent_at).toLocaleString() : ''}</p>
                    {m.body}
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input value={body} onChange={(e) => setBody(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Type a message…" className={inputClass} />
                <button onClick={send} className="px-4 rounded-xl bg-[#0288D1] text-white text-sm font-semibold flex items-center gap-1 shrink-0"><Send className="w-4 h-4" /></button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </Page>
  );
}