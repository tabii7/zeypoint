import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, StatusBadge, inputClass } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { LifeBuoy, Phone, Info } from 'lucide-react';

const CATEGORIES = ['Technical support', 'Billing question', 'Shift issue', 'Account access', 'Other'];

export default function FacilitySupport() {
  const { toast } = useToast();
  const { facility, user } = useFacility();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [priority, setPriority] = useState('medium');
  const [message, setMessage] = useState('');

  const load = async () => {
    try {
      const t = await api.entities.SupportTicket.filter({ opened_by: user?.id }, '-created_date').catch(() => []);
      setTickets(t || []);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { if (user) load(); }, [user]);

  const submit = async () => {
    if (!subject.trim()) { toast({ title: 'Subject required', variant: 'destructive' }); return; }
    try {
      await api.entities.SupportTicket.create({ subject, opened_by: user.id, opened_by_name: facility?.display_name || user.full_name || 'Facility', opened_by_role: 'facility', category, priority, status: 'open', first_message: message });
      setSubject(''); setCategory(CATEGORIES[0]); setPriority('medium'); setMessage('');
      toast({ title: 'Support ticket submitted', description: 'Our team will respond during business hours.' });
      await load();
    } catch (e) {
      toast({ title: 'Could not submit', description: e.message, variant: 'destructive' });
    }
  };

  if (loading) return <Page><LoadingState label="Loading support…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Support" subtitle="Submit a ticket and track its status." />
      <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-[#D93045] flex items-center gap-2">
        <Phone className="w-4 h-4 shrink-0" /> ZEYPOINT is not an emergency service. For emergencies, call 911.
      </div>
      <Card title="New Ticket" className="mb-5">
        <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className={`${inputClass} mb-3`} />
        <div className="grid sm:grid-cols-2 gap-3 mb-3">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className={inputClass}>{['low', 'medium', 'high', 'urgent'].map((p) => <option key={p} value={p}>{p}</option>)}</select>
        </div>
        <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe your issue…" className={inputClass} />
        <button onClick={submit} className="mt-3 px-4 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-semibold">Submit ticket</button>
      </Card>
      {tickets.length === 0 ? (
        <EmptyState icon={LifeBuoy} title="No tickets yet" message="Your submitted support tickets and their status appear here." />
      ) : (
        <div className="space-y-2">
          {tickets.map((t) => (
            <Card key={t.id}>
              <div className="flex items-center justify-between">
                <div><p className="font-semibold text-[#172033]">{t.subject}</p><p className="text-xs text-[#667085] mt-0.5">{t.category} · {t.priority}</p></div>
                <StatusBadge status={t.status} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}