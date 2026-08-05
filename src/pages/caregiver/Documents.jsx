import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { ArrowLeft, FileText, Upload, Check, Clock, AlertCircle, Trash2 } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

export default function Documents() {
  const navigate = useNavigate();
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [userId, setUserId] = useState(null);
  const [scanningIds, setScanningIds] = useState(new Set());
  const [uploadCategory, setUploadCategory] = useState('License');

  useEffect(() => {
    api.auth.me().then(me => {
      setUserId(me?.id || null);
      if (me?.id) {
        api.entities.CaregiverDocument.filter({ user_id: me.id }, '-created_date', 50)
          .then(setDocs)
          .catch(() => setDocs([]))
          .finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    }).catch(() => setLoading(false));
  }, []);

  async function handleUpload(file, category) {
    setUploading(true);
    let created = null;
    try {
      const { file_url } = await api.integrations.Core.UploadFile({ file });
      created = await api.entities.CaregiverDocument.create({
        user_id: userId,
        name: file.name,
        category,
        status: 'pending',
        file_url,
      });
    } catch (e) {
      // Fallback: still create the record without a file
      created = await api.entities.CaregiverDocument.create({
        user_id: userId,
        name: file.name,
        category,
        status: 'pending',
      }).catch(() => null);
    } finally {
      setUploading(false);
    }
    if (!created) return;
    setDocs([created, ...docs]);

    // Auto-scan the document for authenticity (genuine / fake / suspicious).
    setScanningIds(prev => new Set(prev).add(created.id));
    try {
      const res = await api.functions.invoke('verifyDocument', { document_id: created.id });
      const data = res?.data || res;
      setDocs(prev => prev.map(d => d.id === created.id ? {
        ...d,
        status: data.status || d.status,
        scan_verdict: data.scan_verdict,
        scan_confidence: data.scan_confidence,
        scan_notes: data.scan_notes,
        expires: data.expiry_date || d.expires,
      } : d));
    } catch (e) {
      // Scan failed silently — document stays pending for manual review
    } finally {
      setScanningIds(prev => { const n = new Set(prev); n.delete(created.id); return n; });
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

  return (
    <div className="bg-white min-h-screen pb-24">
      <div className="bg-[#0288D1] px-4 pt-4 pb-4">
        <div className="flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <ZeypointLogo to="/app" size={26} />
          <div className="w-9" />
        </div>
      </div>

      <div className="px-4 pt-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Documents & Certificates</h1>
        <p className="text-sm text-gray-500 mb-4">Manage your important documents and certifications.</p>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <StatCard icon={<Check className="w-4 h-4 text-[#159447]" />} value={stats.verified} label="Verified" bg="bg-green-50" />
          <StatCard icon={<Clock className="w-4 h-4 text-[#29B6F6]" />} value={stats.pending} label="Pending" bg="bg-amber-50" />
          <StatCard icon={<AlertCircle className="w-4 h-4 text-[#D93045]" />} value={stats.expiring} label="Expiring" bg="bg-red-50" />
        </div>

        {/* Category selector + upload button */}
        <div className="mb-4 space-y-2">
          <div>
            <label className="text-[10px] font-bold text-[#2E1A47] mb-1.5 block">DOCUMENT TYPE</label>
            <select
              value={uploadCategory}
              onChange={e => setUploadCategory(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-200 border border-gray-100"
            >
              {['License', 'Certification', 'Verification', 'Medical', 'ID', 'Insurance', 'Other'].map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <label className={`flex items-center justify-center gap-2 py-3.5 border-2 border-dashed border-[#2E1A47] rounded-xl text-sm font-bold text-[#2E1A47] ${uploading ? 'opacity-60' : 'cursor-pointer'}`}>
            <Upload className="w-4 h-4" /> {uploading ? 'Uploading...' : 'Upload & Auto-Verify'}
            <input
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              disabled={uploading}
              onChange={e => { const f = e.target.files[0]; if (f) handleUpload(f, uploadCategory); e.target.value = ''; }}
            />
          </label>
          <p className="text-[10px] text-gray-400 text-center">AI scans each upload for authenticity — genuine docs auto-verify, fakes are flagged for review.</p>
        </div>

        {/* Document list */}
        {loading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse" />)}</div>
        ) : docs.length === 0 ? (
          <div className="border border-gray-200 rounded-2xl p-6 text-center">
            <p className="text-3xl mb-2">📄</p>
            <p className="text-sm font-semibold text-gray-700">No documents yet</p>
            <p className="text-xs text-gray-400 mt-1">Upload your licenses, certifications, and IDs to get verified.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {docs.map(doc => <DocCard key={doc.id} doc={doc} scanning={scanningIds.has(doc.id)} onDelete={() => handleDelete(doc.id)} />)}
          </div>
        )}

        <p className="text-center text-xs text-gray-400 mt-4">Documents are securely stored and encrypted.</p>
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

function DocCard({ doc, scanning, onDelete }) {
  const statusConfig = {
    verified: { bg: 'bg-green-100 text-[#159447]', icon: <Check className="w-3 h-3" /> },
    pending: { bg: 'bg-amber-100 text-[#29B6F6]', icon: <Clock className="w-3 h-3" /> },
    expiring: { bg: 'bg-red-100 text-[#D93045]', icon: <AlertCircle className="w-3 h-3" /> },
    rejected: { bg: 'bg-red-100 text-[#D93045]', icon: <AlertCircle className="w-3 h-3" /> },
  };
  const cfg = statusConfig[doc.status] || statusConfig.pending;
  const uploaded = doc.created_date ? new Date(doc.created_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';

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
        <div className="w-11 h-11 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
          <FileText className="w-5 h-5 text-[#2E1A47]" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-gray-900 truncate">{doc.name}</p>
          <p className="text-xs text-gray-400">{doc.category}</p>
          <p className="text-xs text-gray-400 mt-0.5">Uploaded: {uploaded}</p>
          {doc.expires && <p className="text-xs text-gray-400">Expires: {new Date(doc.expires + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>}
        </div>
        <div className="flex flex-col items-end gap-2">
          {scanning ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full bg-purple-100 text-[#2E1A47]">
              <span className="w-2.5 h-2.5 border-2 border-[#2E1A47] border-t-transparent rounded-full animate-spin" /> Scanning…
            </span>
          ) : (
            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full ${cfg.bg}`}>
              {cfg.icon} {doc.status}
            </span>
          )}
          <button onClick={onDelete} className="text-gray-300 hover:text-[#D93045] p-1">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* AI scan verdict */}
      {scanning && (
        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2 text-xs text-[#2E1A47]">
          <span className="w-2 h-2 bg-[#2E1A47] rounded-full animate-pulse" />
          ZEYPOINT AI is checking this document for authenticity…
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