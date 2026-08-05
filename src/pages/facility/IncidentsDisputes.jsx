import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, StatusBadge, inputClass } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { AlertOctagon, LifeBuoy, Info, Phone } from 'lucide-react';

const TYPES = ['Urgent safety concern', 'Caregiver conduct', 'Facility conduct', 'Injury / workplace incident', 'Harassment / discrimination', 'Suspected fraud / timekeeping', 'Payment dispute', 'General'];

export default function IncidentsDisputes() {
  const { toast } = useToast();
  const { facility, user } = useFacility();
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState(TYPES[0]);
  const [priority, setPriority] = useState('medium');
  const [desc, setDesc] = useState('');

  const load = async () => {
    try {
      const [inc, dsp] = await Promise.all([
        api.entities.IncidentReport.filter({ organization_id: facility?.id }).catch(() => []),
        api.entities.Dispute.filter({ raised_by: facility?.id }).catch(() => []),
      ]);
      const merged = [
        ...(inc || []).map((i) => ({ id: 'inc-' + i.id, kind: 'Incident', type: i.incident_type, priority: i.severity, status: i.status, date: i.reported_at, desc: i.description })),
        ...(dsp || []).map((d) => ({ id: 'dsp-' + d.id, kind: 'Dispute', type: d.category, priority: 'medium', status: d.status, date: d.raised_at, desc: d.description })),
      ];
      setCases(merged);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { if (facility) load(); }, [facility]);

  const submit = async () => {
    if (!desc.trim()) { toast({ title: 'Description required', variant: 'destructive' }); return; }
    try {
      if (type === 'Payment dispute') {
        await api.entities.Dispute.create({ related_type: 'payment', raised_by: facility.id, raised_by_name: facility.display_name || facility.organization_name, raised_by_role: 'facility', raised_at: new Date().toISOString(), category: type, description: desc, status: 'open' });
      } else {
        await api.entities.IncidentReport.create({ organization_id: facility.id, location_id: facility.id, reported_by: user?.id || facility.id, reported_by_name: facility.display_name || facility.organization_name, reported_at: new Date().toISOString(), incident_type: type, severity: priority, description: desc, status: 'reported' });
      }
      await api.entities.AuditLog.create({ actor_id: facility.id, action: 'case_opened', entity_type: 'IncidentReport', reason: type });
      setDesc(''); setType(TYPES[0]); setPriority('medium');
      toast({ title: 'Case submitted', description: 'Restricted visibility. A case owner will be assigned.' });
      await load();
    } catch (e) {
      toast({ title: 'Could not submit', description: e.message, variant: 'destructive' });
    }
  };

  if (loading) return <Page><LoadingState label="Loading cases…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Incidents & Disputes" subtitle="Restricted cases with evidence, priority and resolution tracking." />
      <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-[#D93045] flex items-center gap-2">
        <Phone className="w-4 h-4 shrink-0" />
        ZEYPOINT is not an emergency service. For emergencies, call 911 immediately.
      </div>
      <Card title="Open a Case" className="mb-5">
        <div className="grid sm:grid-cols-2 gap-3 mb-3">
          <select value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>{TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className={inputClass}>{['low', 'medium', 'high', 'critical'].map((p) => <option key={p} value={p}>{p}</option>)}</select>
        </div>
        <textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Describe what happened…" className={inputClass} />
        <button onClick={submit} className="mt-3 px-4 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-semibold">Submit case</button>
      </Card>
      {cases.length === 0 ? (
        <EmptyState icon={AlertOctagon} title="No open cases" message="Incidents and disputes you report appear here with status and resolution." />
      ) : (
        <div className="space-y-2">
          {cases.map((c) => (
            <Card key={c.id}>
              <div className="flex items-center justify-between">
                <div><p className="font-semibold text-[#172033]">{c.kind}: {c.type}</p><p className="text-xs text-[#667085] mt-0.5">{c.priority} · {c.date ? new Date(c.date).toLocaleDateString() : ''}</p><p className="text-xs text-[#667085] mt-1">{c.desc}</p></div>
                <StatusBadge status={c.status} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}