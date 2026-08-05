import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { AlertTriangle, Check, MessageSquare, Clock } from 'lucide-react';

export default function DisputeResolution() {
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    api.entities.Timesheet.filter({ status: 'disputed' }, '-shift_date', 50)
      .then(setDisputes)
      .catch(() => setDisputes([]))
      .finally(() => setLoading(false));
  }, []);

  async function resolve(id) {
    await api.entities.Timesheet.update(id, { status: 'approved', notes: note || 'Resolved by admin.' });
    setDisputes(disputes.filter(d => d.id !== id));
    setSelected(null);
    setNote('');
  }

  return (
    <div>
      <div className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-10 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Dispute Resolution</h1>
          <p className="text-xs text-gray-500">Review and resolve reported timesheet disputes</p>
        </div>
        <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-red-100 text-red-700">{disputes.length} open</span>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1 space-y-3">
          {loading ? <p className="text-sm text-gray-400">Loading...</p> :
           disputes.length === 0 ? <Empty icon="✅" title="No open disputes" sub="All timesheet disputes have been resolved." /> :
           disputes.map(d => (
            <button key={d.id} onClick={() => setSelected(d)}
              className={`w-full text-left bg-white rounded-xl border p-4 shadow-sm ${selected?.id === d.id ? 'border-indigo-400 ring-2 ring-indigo-100' : 'border-gray-100'}`}>
              <div className="flex items-center justify-between mb-1">
                <p className="font-semibold text-sm text-gray-900 truncate">{d.facility_name || 'Facility'}</p>
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
              </div>
              <p className="text-xs text-gray-500">{d.caregiver_name || 'Caregiver'} · {d.position || ''}</p>
              <p className="text-xs text-gray-400 mt-1">{d.shift_date ? new Date(d.shift_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''}</p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-2">
          {selected ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <h3 className="font-bold text-gray-900 mb-1">Dispute Details</h3>
              <p className="text-xs text-gray-500 mb-4">Communicate with both parties to resolve the discrepancy.</p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                <InfoCard label="Caregiver" value={selected.caregiver_name || '—'} />
                <InfoCard label="Facility" value={selected.facility_name || '—'} />
                <InfoCard label="Position" value={selected.position || '—'} />
                <InfoCard label="Shift Date" value={selected.shift_date ? new Date(selected.shift_date + 'T00:00:00').toLocaleDateString('en-US') : '—'} />
                <InfoCard label="Hours Worked" value={`${(selected.hours_worked || 0).toFixed(1)} hrs`} />
                <InfoCard label="Gross Pay" value={`$${(selected.gross_pay || 0).toFixed(2)}`} />
              </div>

              {selected.notes && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
                  <p className="text-xs font-semibold text-amber-700 mb-1">Reported Issue</p>
                  <p className="text-sm text-gray-700">{selected.notes}</p>
                </div>
              )}

              <div className="border-t border-gray-100 pt-4">
                <label className="text-xs font-semibold text-gray-700 mb-1.5 block">Resolution Notes</label>
                <textarea value={note} onChange={e => setNote(e.target.value)} rows={3}
                  placeholder="Document the resolution communicated to both parties..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <button onClick={() => resolve(selected.id)} className="px-4 py-2 rounded-lg bg-[#6366f1] text-white text-sm font-semibold flex items-center gap-2 hover:bg-indigo-700"><Check className="w-4 h-4" /> Mark Resolved</button>
                  <button className="px-4 py-2 rounded-lg bg-white border border-gray-200 text-gray-600 text-sm font-semibold flex items-center gap-2"><MessageSquare className="w-4 h-4" /> Message Caregiver</button>
                  <button className="px-4 py-2 rounded-lg bg-white border border-gray-200 text-gray-600 text-sm font-semibold flex items-center gap-2"><MessageSquare className="w-4 h-4" /> Message Facility</button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <Clock className="w-8 h-8 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500">Select a dispute to review the details.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoCard({ label, value }) {
  return (
    <div className="border border-gray-100 rounded-lg p-3">
      <p className="text-[10px] text-gray-400 font-medium">{label}</p>
      <p className="text-sm font-semibold text-gray-900">{value}</p>
    </div>
  );
}

function Empty({ icon, title, sub }) {
  return (
    <div className="p-8 text-center">
      <div className="text-3xl mb-2">{icon}</div>
      <p className="text-sm font-semibold text-gray-700">{title}</p>
      <p className="text-xs text-gray-400 mt-1">{sub}</p>
    </div>
  );
}