import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { ArrowLeft, FileText, Upload, Check, Clock, AlertCircle, Trash2, BadgeCheck } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

const CATEGORIES = ['License', 'Certification', 'Verification', 'Medical', 'ID', 'Insurance', 'Other'];

export default function CredentialCenter() {
  const navigate = useNavigate();
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [userId, setUserId] = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [scanningIds, setScanningIds] = useState(new Set());
  const [newDoc, setNewDoc] = useState({ name: '', category: 'License', expires: '' });

  useEffect(() => {
    api.auth.me().then(me => {
      setUserId(me?.id || null);
      if (me?.id) {
        api.entities.CaregiverDocument.filter({ user_id: me.id }, '-created_date', 100)
          .then(setDocs)
          .catch(() => setDocs([]))
          .finally(() => setLoading(false));
      } else setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  function runScan(created) {
    setScanningIds(prev => new Set(prev).add(created.id));
    api.functions.invoke('verifyDocument', { document_id: created.id })
      .then(res => {
        const data = res?.data || res;
        setDocs(prev => prev.map(d => d.id === created.id ? {
          ...d,
          status: data.status || d.status,
          scan_verdict: data.scan_verdict,
          scan_confidence: data.scan_confidence,
          scan_notes: data.scan_notes,
          expires: data.expiry_date || d.expires,
        } : d));
      })
      .catch(() => {})
      .finally(() => setScanningIds(prev => { const n = new Set(prev); n.delete(created.id); return n; }));
  }

  async function handleUpload(file) {
    setUploading(true);
    try {
      const { file_url } = await api.integrations.Core.UploadFile({ file });
      const created = await api.entities.CaregiverDocument.create({
        user_id: userId, name: newDoc.name || file.name, category: newDoc.category,
        status: 'pending', expires: newDoc.expires || undefined, file_url,
      });
      setDocs([created, ...docs]);
      setShowUpload(false);
      setNewDoc({ name: '', category: 'License', expires: '' });
      runScan(created);
    } catch (e) {
      const created = await api.entities.CaregiverDocument.create({
        user_id: userId, name: newDoc.name || file.name, category: newDoc.category,
        status: 'pending', expires: newDoc.expires || undefined,
      }).catch(() => null);
      if (created) { setDocs([created, ...docs]); setShowUpload(false); runScan(created); }
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id) {
    await api.entities.CaregiverDocument.delete(id).catch(() => {});
    setDocs(docs.filter(d => d.id !== id));
  }

  const stats = {
    verified: docs.filter(d => d.status === 'verified').length,
    pending: docs.filter(d => d.status === 'pending').length,
    expiring: docs.filter(d => d.status === 'expiring').length,
  };
  const completion = docs.length > 0 ? Math.round((stats.verified / docs.length) * 100) : 0;

  return (
    <div className="bg-white min-h-screen pb-24">
      <div className="bg-[#0288D1] px-4 pt-4 pb-4">
        <div className="flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><ArrowLeft className="w-5 h-5 text-white" /></button>
          <ZeypointLogo to="/app" size={26} />
          <div className="w-9" />
        </div>
      </div>

      <div className="px-4 pt-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Credential Center</h1>
        <p className="text-sm text-gray-500 mb-4">Manage your professional licenses, certifications, and compliance documents.</p>

        <div className="bg-gradient-to-br from-[#2E1A47] to-[#5A2AA8] rounded-2xl p-4 text-white mb-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-xs text-white/70">Compliance Score</p>
              <p className="text-2xl font-bold">{completion}%</p>
            </div>
            <BadgeCheck className="w-8 h-8 opacity-80" />
          </div>
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <div className="h-full bg-white rounded-full" style={{ width: `${completion}%` }} />
          </div>
          <p className="text-xs text-white/70 mt-2">{stats.verified} of {docs.length} credentials verified</p>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4">
          <StatCard icon={<Check className="w-4 h-4 text-[#159447]" />} value={stats.verified} label="Verified" bg="bg-green-50" />
          <StatCard icon={<Clock className="w-4 h-4 text-[#29B6F6]" />} value={stats.pending} label="Pending" bg="bg-amber-50" />
          <StatCard icon={<AlertCircle className="w-4 h-4 text-[#D93045]" />} value={stats.expiring} label="Expiring" bg="bg-red-50" />
        </div>

        {!showUpload ? (
          <button onClick={() => setShowUpload(true)} className="w-full flex items-center justify-center gap-2 py-3.5 border-2 border-dashed border-[#2E1A47] rounded-xl text-sm font-bold text-[#2E1A47] mb-4">
            <Upload className="w-4 h-4" /> Add Credential
          </button>
        ) : (
          <div className="border border-gray-200 rounded-2xl p-4 mb-4 space-y-3">
            <div>
              <label className="text-xs font-bold text-[#2E1A47] mb-1.5 block">Credential Name</label>
              <input value={newDoc.name} onChange={e => setNewDoc({ ...newDoc, name: e.target.value })} placeholder="e.g. RN License" className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-100 focus:outline-none" />
            </div>
            <div>
              <label className="text-xs font-bold text-[#2E1A47] mb-1.5 block">Category</label>
              <select value={newDoc.category} onChange={e => setNewDoc({ ...newDoc, category: e.target.value })} className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-100 focus:outline-none">
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-[#2E1A47] mb-1.5 block">Expiration Date (optional)</label>
              <input type="date" value={newDoc.expires} onChange={e => setNewDoc({ ...newDoc, expires: e.target.value })} className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-100 focus:outline-none" />
            </div>
            <label className={`flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white bg-[#0288D1] ${uploading ? 'opacity-60' : 'cursor-pointer'}`}>
              <Upload className="w-4 h-4" /> {uploading ? 'Uploading...' : 'Upload File'}
              <input type="file" className="hidden" disabled={uploading} onChange={e => { const f = e.target.files[0]; if (f) handleUpload(f); e.target.value = ''; }} />
            </label>
            <p className="text-[10px] text-gray-400 text-center">Each upload is auto-scanned by ZEYPOINT AI for authenticity. Genuine docs are verified; fakes are flagged for admin review.</p>
            <button onClick={() => setShowUpload(false)} className="w-full py-2 text-xs text-gray-500 font-semibold">Cancel</button>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse" />)}</div>
        ) : docs.length === 0 ? (
          <div className="border border-gray-200 rounded-2xl p-6 text-center">
            <p className="text-3xl mb-2">📋</p>
            <p className="text-sm font-semibold text-gray-700">No credentials uploaded</p>
            <p className="text-xs text-gray-400 mt-1">Add your licenses and certifications to complete your compliance profile.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {docs.map(doc => <CredCard key={doc.id} doc={doc} scanning={scanningIds.has(doc.id)} onDelete={() => handleDelete(doc.id)} />)}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, value, label, bg }) {
  return (
    <div className={`${bg} rounded-xl p-3 text-center`}>
      <div className="flex justify-center mb-1">{icon}</div>
      <p className="text-lg font-bold text-gray-900">{value}</p>
      <p className="text-[10px] text-gray-500">{label}</p>
    </div>
  );
}

function CredCard({ doc, scanning, onDelete }) {
  const statusConfig = {
    verified: { bg: 'bg-green-100 text-[#159447]', icon: <Check className="w-3 h-3" /> },
    pending: { bg: 'bg-amber-100 text-[#29B6F6]', icon: <Clock className="w-3 h-3" /> },
    expiring: { bg: 'bg-red-100 text-[#D93045]', icon: <AlertCircle className="w-3 h-3" /> },
    rejected: { bg: 'bg-red-100 text-[#D93045]', icon: <AlertCircle className="w-3 h-3" /> },
  };
  const cfg = statusConfig[doc.status] || statusConfig.pending;
  const verdictConfig = {
    genuine: { label: 'Genuine', bg: 'bg-green-50 text-[#159447]', dot: 'bg-[#159447]' },
    suspicious: { label: 'Suspicious', bg: 'bg-amber-50 text-[#29B6F6]', dot: 'bg-[#29B6F6]' },
    fake: { label: 'Fake', bg: 'bg-red-50 text-[#D93045]', dot: 'bg-[#D93045]' },
    not_scanned: null,
  };
  const verdict = doc.scan_verdict ? verdictConfig[doc.scan_verdict] : null;
  return (
    <div className="border border-gray-200 rounded-2xl p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-xl bg-purple-50 flex items-center justify-center shrink-0"><FileText className="w-5 h-5 text-[#2E1A47]" /></div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-gray-900 truncate">{doc.name}</p>
          <p className="text-xs text-gray-400">{doc.category}</p>
          {doc.expires && <p className="text-xs text-gray-400 mt-0.5">Expires: {new Date(doc.expires + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>}
          {doc.file_url && <a href={doc.file_url} target="_blank" rel="noreferrer" className="text-xs text-[#2E1A47] hover:underline">View file</a>}
        </div>
        <div className="flex flex-col items-end gap-2">
          {scanning ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full bg-purple-100 text-[#2E1A47]">
              <span className="w-2.5 h-2.5 border-2 border-[#2E1A47] border-t-transparent rounded-full animate-spin" /> Scanning…
            </span>
          ) : (
            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full ${cfg.bg}`}>{cfg.icon} {doc.status}</span>
          )}
          <button onClick={onDelete} className="text-gray-300 hover:text-[#D93045] p-1"><Trash2 className="w-4 h-4" /></button>
        </div>
      </div>
      {scanning && (
        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2 text-xs text-[#2E1A47]">
          <span className="w-2 h-2 bg-[#2E1A47] rounded-full animate-pulse" />
          ZEYPOINT AI is verifying this document for authenticity…
        </div>
      )}
      {!scanning && verdict && (
        <div className={`mt-3 pt-3 border-t border-gray-100 ${verdict.bg} -mx-4 -mb-4 px-4 py-3 rounded-b-2xl`}>
          <div className="flex items-center gap-2 mb-1">
            <span className={`w-2 h-2 rounded-full ${verdict.dot}`} />
            <span className="text-[11px] font-bold">AI Scan: {verdict.label}{doc.scan_confidence ? ` · ${Math.round(doc.scan_confidence)}%` : ''}</span>
          </div>
          {doc.scan_notes && <p className="text-[11px] text-gray-600 leading-relaxed">{doc.scan_notes}</p>}
        </div>
      )}
    </div>
  );
}

function ZeyLogo() {
  return (
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center"><span className="text-white font-extrabold text-base">7</span></div>
      <div>
        <div className="text-white font-extrabold text-sm leading-none">ZEYPOINT</div>
        <div className="text-white/60 text-[8px] tracking-widest">CARE YOU CAN TRUST</div>
      </div>
    </div>
  );
}