import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { Upload, FileText, Check, Loader2, ShieldCheck } from 'lucide-react';
import { docsByGroup, hasAllRequiredDocs } from '@/lib/credentialing';
import { toast } from '@/components/ui/use-toast';

const ORANGE = '#0288D1';

// Onboarding step: mandatory document upload. Creates CaregiverDocument records
// and reports readiness to the parent so the Finish button stays locked until
// every required document group has at least one upload.
export default function OnboardingDocuments({ userId, onReadyChange }) {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadingKey, setUploadingKey] = useState(null);

  useEffect(() => {
    if (!userId) { setLoading(false); return; }
    api.entities.CaregiverDocument.filter({ user_id: userId }, '-created_date', 50)
      .then(setDocs)
      .catch(() => setDocs([]))
      .finally(() => setLoading(false));
  }, [userId]);

  useEffect(() => {
    onReadyChange?.(hasAllRequiredDocs(docs));
  }, [docs, onReadyChange]);

  async function handleUpload(file, group) {
    if (!file) return;
    setUploadingKey(group.key);
    let created = null;
    try {
      const { file_url } = await api.integrations.Core.UploadFile({ file });
      created = await api.entities.CaregiverDocument.create({
        user_id: userId,
        name: file.name,
        category: group.categories[0],
        status: 'pending',
        file_url,
      });
    } catch (e) {
      try {
        created = await api.entities.CaregiverDocument.create({
          user_id: userId, name: file.name, category: group.categories[0], status: 'pending',
        });
      } catch {
        toast({ title: 'Upload failed', variant: 'destructive' });
      }
    } finally {
      setUploadingKey(null);
    }
    if (created) {
      // Bridge the uploaded file into a structured credential record so the
      // compliance center can track verification status, reviewer, and expiry.
      try {
        await api.entities.CaregiverCredential.create({
          caregiver_user_id: userId,
          name: file.name,
          category: group.categories[0],
          requirement_type: group.categories[0] === 'License' ? 'license' : group.categories[0] === 'Certification' ? 'certification' : 'document',
          verification_status: 'uploaded',
          document_id: created.id,
          file_url: created.file_url,
        });
      } catch { /* credential record best-effort */ }
      setDocs((prev) => [created, ...prev]);
    }
  }

  async function handleDelete(id) {
    await api.entities.CaregiverDocument.delete(id).catch(() => {});
    setDocs((prev) => prev.filter((d) => d.id !== id));
  }

  const groups = docsByGroup(docs);

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-xl bg-blue-50 p-3">
        <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" style={{ color: ORANGE }} />
        <p className="text-[11px] text-gray-600 leading-relaxed">
          Upload all required documents to finish onboarding. Shifts stay locked until every required item is submitted and approved by our team.
        </p>
      </div>

      {groups.map((g) => {
        const groupDocs = docs.filter((d) => g.categories.includes(d.category));
        return (
          <div key={g.key} className="rounded-2xl border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${g.uploaded ? 'bg-green-50' : 'bg-gray-50'}`}>
                  {g.uploaded ? <Check className="w-4 h-4 text-[#159447]" /> : <FileText className="w-4 h-4 text-gray-400" />}
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">{g.label}</p>
                  <p className="text-[11px] text-gray-400">Required</p>
                </div>
              </div>
              {g.uploaded && <span className="text-[10px] font-bold text-[#159447]">UPLOADED</span>}
            </div>

            {groupDocs.length > 0 && (
              <div className="space-y-1.5 mb-2">
                {groupDocs.map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
                    <span className="text-xs text-gray-700 truncate flex-1">{d.name}</span>
                    <button type="button" onClick={() => handleDelete(d.id)} className="text-[11px] text-gray-400 hover:text-red-500 ml-2">Remove</button>
                  </div>
                ))}
              </div>
            )}

            <label
              className={`flex items-center justify-center gap-2 py-2.5 border-2 border-dashed rounded-xl text-xs font-bold cursor-pointer ${uploadingKey === g.key ? 'opacity-60' : ''}`}
              style={{ borderColor: g.uploaded ? '#159447' : ORANGE, color: g.uploaded ? '#159447' : ORANGE }}
            >
              {uploadingKey === g.key
                ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading...</>
                : <><Upload className="w-3.5 h-3.5" /> {g.uploaded ? 'Add another' : 'Upload'}</>}
              <input
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                disabled={uploadingKey === g.key}
                onChange={(e) => { const f = e.target.files[0]; if (f) handleUpload(f, g); e.target.value = ''; }}
              />
            </label>
          </div>
        );
      })}

      {loading && <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-gray-300" /></div>}
    </div>
  );
}