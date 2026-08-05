import React, { useState, useEffect, useMemo } from 'react';
import { api } from '@/api/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, CheckCircle2, DollarSign, Clock, AlertTriangle } from 'lucide-react';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';

const STATUSES = ['all', 'submitted', 'approved', 'disputed', 'completed', 'clocked_in', 'scheduled'];

export default function AdminPayments() {
  const { toast } = useToast();
  const [rows, setRows] = useState(null);
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(null);

  useEffect(() => { load(); }, []);
  async function load() {
    try { setRows(await api.entities.Timesheet.list('-shift_date', 500)); }
    catch { setRows([]); }
  }

  const filtered = useMemo(() => rows ? (filter === 'all' ? rows : rows.filter(r => r.status === filter)) : [], [rows, filter]);

  const stats = useMemo(() => {
    if (!rows) return { gross: 0, pending: 0, disputed: 0 };
    return {
      gross: rows.reduce((s, r) => s + (r.net_pay || r.gross_pay || 0), 0),
      pending: rows.filter(r => r.status === 'submitted').length,
      disputed: rows.filter(r => r.status === 'disputed').length,
    };
  }, [rows]);

  async function approve(id) {
    setBusy(id);
    try {
      await api.entities.Timesheet.update(id, { status: 'approved', facility_confirmed: true, facility_confirmed_at: new Date().toISOString() });
      setRows(p => p.map(r => r.id === id ? { ...r, status: 'approved' } : r));
      toast({ title: 'Timesheet approved' });
    } catch (e) {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' });
    } finally { setBusy(null); }
  }

  return (
    <div>
      <AdminPageHeader title="Payments & Earnings" subtitle="Review timesheets and approve payouts" />
      <div className="p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatBox icon={DollarSign} label="Total Payouts" value={`$${stats.gross.toLocaleString('en-US', { maximumFractionDigits: 0 })}`} color="#22c55e" />
          <StatBox icon={Clock} label="Pending Approval" value={stats.pending} color="#f59e0b" />
          <StatBox icon={AlertTriangle} label="Disputed" value={stats.disputed} color="#ef4444" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {STATUSES.map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-full capitalize ${filter === s ? 'bg-[#6366f1] text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400">
                <th className="text-left py-3 px-4 font-semibold">Caregiver</th>
                <th className="text-left py-3 px-4 font-semibold">Facility</th>
                <th className="text-left py-3 px-4 font-semibold">Date</th>
                <th className="text-left py-3 px-4 font-semibold">Hours</th>
                <th className="text-left py-3 px-4 font-semibold">Net Pay</th>
                <th className="text-left py-3 px-4 font-semibold">Status</th>
                <th className="text-right py-3 px-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!rows ? (
                <tr><td colSpan={7} className="text-center py-10 text-gray-400"><Loader2 className="w-5 h-5 animate-spin inline" /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-10 text-gray-400">No timesheets found</td></tr>
              ) : filtered.map(r => (
                <tr key={r.id} className="border-b border-gray-50 last:border-0">
                  <td className="py-3 px-4 text-gray-900 font-medium">{r.caregiver_name || '—'}</td>
                  <td className="py-3 px-4 text-gray-600 truncate max-w-[140px]">{r.facility_name || '—'}</td>
                  <td className="py-3 px-4 text-gray-600">{r.shift_date || '—'}</td>
                  <td className="py-3 px-4 text-gray-700">{r.hours_worked?.toFixed?.(1) || '—'}</td>
                  <td className="py-3 px-4 text-gray-900 font-semibold">${(r.net_pay || r.gross_pay || 0).toFixed(2)}</td>
                  <td className="py-3 px-4"><PayPill status={r.status} /></td>
                  <td className="py-3 px-4 text-right">
                    {r.status === 'submitted' && (
                      <button onClick={() => approve(r.id)} disabled={busy === r.id}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 hover:bg-green-50 px-2.5 py-1.5 rounded-lg disabled:opacity-50">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatBox({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
        <Icon className="w-5 h-5" style={{ color }} />
      </div>
      <div><p className="text-xl font-bold text-gray-900">{value}</p><p className="text-[11px] text-gray-400">{label}</p></div>
    </div>
  );
}

function PayPill({ status }) {
  const map = {
    approved: 'bg-green-100 text-green-700',
    submitted: 'bg-amber-100 text-amber-700',
    disputed: 'bg-red-100 text-red-700',
    completed: 'bg-indigo-100 text-indigo-700',
    clocked_in: 'bg-blue-100 text-blue-700',
    scheduled: 'bg-gray-100 text-gray-600',
  };
  return <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${map[status] || map.scheduled}`}>{(status || '').replace('_', ' ')}</span>;
}