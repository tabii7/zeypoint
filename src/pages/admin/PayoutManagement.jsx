import React, { useState, useEffect, useMemo } from 'react';
import { api } from '@/api/apiClient';
import { useToast } from '@/components/ui/use-toast';
import {
  Loader2, DollarSign, Clock, CheckCircle2, AlertCircle, Banknote,
  PauseCircle, PlayCircle, XCircle,
} from 'lucide-react';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';

const FILTERS = ['all', 'awaiting_approval', 'under_review', 'approved', 'processing', 'paid', 'on_hold', 'failed'];
const TERMINAL = ['paid', 'failed', 'reversed'];

export default function PayoutManagement() {
  const { toast } = useToast();
  const [rows, setRows] = useState(null);
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(null);

  useEffect(() => { load(); }, []);
  async function load() {
    try { setRows(await api.entities.CaregiverPayment.list('-created_date', 500)); }
    catch { setRows([]); }
  }

  const filtered = useMemo(
    () => rows ? (filter === 'all' ? rows : rows.filter(r => r.status === filter)) : [],
    [rows, filter]
  );

  const stats = useMemo(() => {
    if (!rows) return { gross: 0, net: 0, paid: 0, outstanding: 0, pending: 0 };
    const sum = (fn) => rows.reduce((s, r) => s + (Number(r[fn]) || 0), 0);
    const paidRows = rows.filter(r => r.status === 'paid');
    const outstandingRows = rows.filter(r => !TERMINAL.includes(r.status));
    return {
      gross: sum('gross_amount'),
      net: sum('net_amount'),
      paid: paidRows.reduce((s, r) => s + (Number(r.net_amount) || 0), 0),
      outstanding: outstandingRows.reduce((s, r) => s + (Number(r.net_amount) || 0), 0),
      pending: rows.filter(r => ['awaiting_approval', 'under_review', 'approved'].includes(r.status)).length,
    };
  }, [rows]);

  async function updateStatus(id, status, extra, label) {
    setBusy(id);
    try {
      const updated = await api.entities.CaregiverPayment.update(id, { status, ...extra });
      setRows(p => p.map(r => r.id === id ? { ...r, ...updated } : r));
      toast({ title: label || `Payout marked ${status.replace('_', ' ')}` });
    } catch (e) {
      toast({ title: 'Update failed', description: e.message, variant: 'destructive' });
    } finally { setBusy(null); }
  }

  const money = (n) => `$${(Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div>
      <AdminPageHeader title="Payout Management" subtitle="Track shift payments, monitor earnings, and settle caregiver payouts" />
      <div className="p-6 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <StatBox icon={DollarSign} label="Total Earnings (gross)" value={money(stats.gross)} color="#6366f1" />
          <StatBox icon={Banknote} label="Total Net to Pay" value={money(stats.net)} color="#0288D1" />
          <StatBox icon={CheckCircle2} label="Paid Out" value={money(stats.paid)} color="#22c55e" />
          <StatBox icon={Clock} label="Outstanding" value={money(stats.outstanding)} color="#f59e0b" />
          <StatBox icon={AlertCircle} label="Pending Review" value={stats.pending} color="#ef4444" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map(s => (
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
                <th className="text-left py-3 px-4 font-semibold">Period</th>
                <th className="text-left py-3 px-4 font-semibold">Hours</th>
                <th className="text-left py-3 px-4 font-semibold">Gross</th>
                <th className="text-left py-3 px-4 font-semibold">Net</th>
                <th className="text-left py-3 px-4 font-semibold">Status</th>
                <th className="text-right py-3 px-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!rows ? (
                <tr><td colSpan={8} className="text-center py-10 text-gray-400"><Loader2 className="w-5 h-5 animate-spin inline" /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-10 text-gray-400">No payouts found</td></tr>
              ) : filtered.map(r => (
                <tr key={r.id} className="border-b border-gray-50 last:border-0">
                  <td className="py-3 px-4 text-gray-900 font-medium">{r.caregiver_name || '—'}</td>
                  <td className="py-3 px-4 text-gray-600 truncate max-w-[140px]">{r.facility_name || '—'}</td>
                  <td className="py-3 px-4 text-gray-600 whitespace-nowrap">{[r.period_start, r.period_end].filter(Boolean).join(' → ') || '—'}</td>
                  <td className="py-3 px-4 text-gray-700">{(Number(r.regular_hours) || 0).toFixed(1)}{Number(r.overtime_hours) ? ` +${r.overtime_hours}ot` : ''}</td>
                  <td className="py-3 px-4 text-gray-700">{money(r.gross_amount)}</td>
                  <td className="py-3 px-4 text-gray-900 font-semibold">{money(r.net_amount)}</td>
                  <td className="py-3 px-4"><PayPill status={r.status} /></td>
                  <td className="py-3 px-4 text-right"><RowActions row={r} busy={busy} updateStatus={updateStatus} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function RowActions({ row, busy, updateStatus }) {
  const id = row.id;
  const s = row.status;
  const disabled = busy === id;
  const btn = (Icon, label, onClick, color) => (
    <button onClick={onClick} disabled={disabled}
      className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg disabled:opacity-50 ${color}`}>
      <Icon className="w-3.5 h-3.5" /> {label}
    </button>
  );

  if (s === 'paid' || s === 'failed' || s === 'reversed') {
    return <span className="text-[10px] text-gray-400">Settled</span>;
  }

  return (
    <div className="flex items-center justify-end gap-1.5 flex-wrap">
      {['awaiting_approval', 'under_review', 'approved'].includes(s) &&
        btn(CheckCircle2, 'Approve', () => updateStatus(id, 'processing', undefined, 'Payout approved & processing'), 'text-green-700 hover:bg-green-50')}
      {s === 'processing' &&
        btn(CheckCircle2, 'Mark paid', () => updateStatus(id, 'paid', { paid_at: new Date().toISOString() }, 'Payout settled as paid'), 'text-green-700 hover:bg-green-50')}
      {s === 'processing' &&
        btn(XCircle, 'Fail', () => updateStatus(id, 'failed', undefined, 'Payout marked failed'), 'text-red-600 hover:bg-red-50')}
      {s === 'on_hold' &&
        btn(PlayCircle, 'Resume', () => updateStatus(id, 'awaiting_approval', undefined, 'Payout resumed'), 'text-indigo-600 hover:bg-indigo-50')}
      {!['on_hold'].includes(s) &&
        btn(PauseCircle, 'Hold', () => updateStatus(id, 'on_hold', undefined, 'Payout placed on hold'), 'text-amber-600 hover:bg-amber-50')}
    </div>
  );
}

function StatBox({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${color}15` }}>
        <Icon className="w-5 h-5" style={{ color }} />
      </div>
      <div className="min-w-0"><p className="text-lg font-bold text-gray-900 truncate">{value}</p><p className="text-[11px] text-gray-400 truncate">{label}</p></div>
    </div>
  );
}

function PayPill({ status }) {
  const map = {
    not_eligible: 'bg-gray-100 text-gray-500',
    awaiting_timesheet: 'bg-gray-100 text-gray-600',
    awaiting_approval: 'bg-amber-100 text-amber-700',
    under_review: 'bg-amber-100 text-amber-700',
    approved: 'bg-indigo-100 text-indigo-700',
    processing: 'bg-blue-100 text-blue-700',
    paid: 'bg-green-100 text-green-700',
    failed: 'bg-red-100 text-red-700',
    reversed: 'bg-gray-200 text-gray-600',
    on_hold: 'bg-orange-100 text-orange-700',
  };
  return <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize whitespace-nowrap ${map[status] || map.not_eligible}`}>{(status || '').replace('_', ' ')}</span>;
}