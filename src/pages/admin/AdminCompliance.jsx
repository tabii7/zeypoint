import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { ShieldCheck, Check, X, Flag } from 'lucide-react';

export default function AdminCompliance() {
  const [tab, setTab] = useState('caregivers');
  const [docs, setDocs] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.entities.CaregiverDocument.filter({}, '-created_date', 100).catch(() => []),
      api.entities.Facility.list().catch(() => []),
    ]).then(([d, f]) => {
      setDocs(d || []);
      setFacilities(f || []);
    }).finally(() => setLoading(false));
  }, []);

  async function updateDocStatus(id, status) {
    await api.entities.CaregiverDocument.update(id, { status });
    setDocs(docs.map(d => d.id === id ? { ...d, status } : d));
  }

  async function setFacilityVerified(id, verified) {
    await api.entities.Facility.update(id, { verified, status: verified ? 'active' : 'under_review' });
    setFacilities(facilities.map(f => f.id === id ? { ...f, verified, status: verified ? 'active' : 'under_review' } : f));
  }

  const pendingDocs = docs.filter(d => d.status === 'pending');
  const unverifiedFacilities = facilities.filter(f => !f.verified);

  return (
    <div>
      <div className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-10 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Compliance Center</h1>
          <p className="text-xs text-gray-500">Review caregiver certifications and facility license documentation</p>
        </div>
        <ShieldCheck className="w-6 h-6 text-[#6366f1]" />
      </div>

      <div className="p-6">
        <div className="flex gap-2 mb-5">
          {[
            { key: 'caregivers', label: 'Caregiver Certifications', count: pendingDocs.length },
            { key: 'facilities', label: 'Facility Licenses', count: unverifiedFacilities.length },
          ].map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${tab === t.key ? 'bg-[#6366f1] text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
              {t.label} <span className="ml-1 text-xs opacity-70">({t.count})</span>
            </button>
          ))}
        </div>

        {tab === 'caregivers' ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            {loading ? (
              <p className="p-8 text-center text-sm text-gray-400">Loading...</p>
            ) : pendingDocs.length === 0 ? (
              <Empty icon="✅" title="All caught up" sub="No pending caregiver documents to review." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">Document</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">Category</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">Uploaded</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">Expires</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-400 text-xs">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingDocs.map(d => (
                      <tr key={d.id} className="border-b border-gray-50 last:border-0">
                        <td className="py-3 px-4">
                          <p className="font-medium text-gray-900">{d.name}</p>
                          {d.file_url && <a href={d.file_url} target="_blank" rel="noreferrer" className="text-xs text-indigo-500 hover:underline">View file</a>}
                        </td>
                        <td className="py-3 px-4 text-gray-600">{d.category}</td>
                        <td className="py-3 px-4 text-gray-600">{d.created_date ? new Date(d.created_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</td>
                        <td className="py-3 px-4 text-gray-600">{d.expires ? new Date(d.expires + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <ActionBtn color="green" onClick={() => updateDocStatus(d.id, 'verified')}><Check className="w-3 h-3" /> Approve</ActionBtn>
                            <ActionBtn color="red" onClick={() => updateDocStatus(d.id, 'rejected')}><X className="w-3 h-3" /> Reject</ActionBtn>
                            <ActionBtn color="amber" onClick={() => updateDocStatus(d.id, 'expiring')}><Flag className="w-3 h-3" /> Flag</ActionBtn>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            {loading ? (
              <p className="p-8 text-center text-sm text-gray-400">Loading...</p>
            ) : unverifiedFacilities.length === 0 ? (
              <Empty icon="🏛️" title="All facilities verified" sub="No facilities pending license verification." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">Facility</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">Type</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">License #</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">State</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-400 text-xs">Status</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-400 text-xs">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unverifiedFacilities.map(f => (
                      <tr key={f.id} className="border-b border-gray-50 last:border-0">
                        <td className="py-3 px-4 font-medium text-gray-900">{f.display_name || f.organization_name}</td>
                        <td className="py-3 px-4 text-gray-600">{f.facility_type}</td>
                        <td className="py-3 px-4 text-gray-600">{f.license_number || '—'}</td>
                        <td className="py-3 px-4 text-gray-600">{f.license_state || '—'}</td>
                        <td className="py-3 px-4"><span className="text-xs font-semibold px-2 py-1 rounded-full bg-amber-100 text-amber-700">{f.status}</span></td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <ActionBtn color="green" onClick={() => setFacilityVerified(f.id, true)}><Check className="w-3 h-3" /> Verify</ActionBtn>
                            <ActionBtn color="red" onClick={() => setFacilityVerified(f.id, false)}><Flag className="w-3 h-3" /> Flag</ActionBtn>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ActionBtn({ color, children, onClick }) {
  const map = { green: 'bg-green-100 text-green-700 hover:bg-green-200', red: 'bg-red-100 text-red-700 hover:bg-red-200', amber: 'bg-amber-100 text-amber-700 hover:bg-amber-200' };
  return <button onClick={onClick} className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${map[color]}`}>{children}</button>;
}

function Empty({ icon, title, sub }) {
  return (
    <div className="p-12 text-center">
      <div className="text-4xl mb-2">{icon}</div>
      <p className="text-sm font-semibold text-gray-700">{title}</p>
      <p className="text-xs text-gray-400 mt-1">{sub}</p>
    </div>
  );
}