import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { US_STATES } from '@/lib/usStates';
import { ArrowLeft, Camera, Check, Loader2 } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

export default function PersonalInfo() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    profession: 'CNA',
    preferred_name: '',
    date_of_birth: '',
    address: '',
    city: '',
    county: '',
    state: '',
    zip: '',
    bio: '',
    profile_photo: '',
  });

  useEffect(() => {
    api.auth.me().then(u => {
      setUser(u);
      setForm(f => ({
        ...f,
        full_name: u?.full_name || '',
        email: u?.email || '',
      }));
      if (u?.id) {
        api.entities.CaregiverProfile.filter({ user_id: u.id })
          .then(profs => {
            const p = profs?.[0];
            if (p) {
              setProfile(p);
              setForm(f => ({
                ...f,
                full_name: p.preferred_name || `${p.first_name || ''} ${p.last_name || ''}`.trim() || f.full_name,
                phone: p.phone || '',
                profession: p.profession || 'CNA',
                preferred_name: p.preferred_name || '',
                date_of_birth: p.date_of_birth || '',
                address: p.address || '',
                city: p.city || '',
                county: p.county || '',
                state: p.state || '',
                zip: p.zip || '',
                bio: p.biography || '',
                profile_photo: p.profile_photo || '',
              }));
            }
          })
          .catch(() => {});
      }
    }).catch(() => {});
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      await api.auth.updateMe({ full_name: form.full_name }).catch(() => {});
      const [firstName, ...rest] = (form.full_name || '').split(' ');
      const lastName = rest.join(' ');
      const payload = {
        user_id: user?.id,
        first_name: firstName,
        last_name: lastName,
        preferred_name: form.preferred_name || form.full_name,
        phone: form.phone,
        profession: form.profession,
        date_of_birth: form.date_of_birth,
        address: form.address,
        city: form.city,
        county: form.county,
        state: form.state,
        zip: form.zip,
        biography: form.bio,
        profile_photo: form.profile_photo,
      };
      if (profile?.id) {
        await api.entities.CaregiverProfile.update(profile.id, payload);
      } else {
        const created = await api.entities.CaregiverProfile.create(payload);
        setProfile(created);
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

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
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Personal Information</h1>
        <p className="text-sm text-gray-500 mb-4">Update your personal and contact details.</p>

        <div className="flex flex-col items-center mb-6">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#2E1A47] to-[#0288D1] flex items-center justify-center text-white text-3xl font-bold overflow-hidden">
              {form.profile_photo
                ? <img src={form.profile_photo} alt="profile" className="w-full h-full object-cover" />
                : (form.full_name || 'J')[0]}
            </div>
            <label className={`absolute bottom-0 right-0 w-8 h-8 bg-[#0288D1] rounded-full flex items-center justify-center border-2 border-white cursor-pointer ${uploadingPhoto ? 'opacity-60' : ''}`}>
              {uploadingPhoto ? <Loader2 className="w-3.5 h-3.5 text-white animate-spin" /> : <Camera className="w-3.5 h-3.5 text-white" />}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploadingPhoto}
                onChange={async (e) => {
                  const f = e.target.files[0];
                  e.target.value = '';
                  if (!f) return;
                  setUploadingPhoto(true);
                  try {
                    const { file_url } = await api.integrations.Core.UploadFile({ file: f });
                    setForm(prev => ({ ...prev, profile_photo: file_url }));
                    if (profile?.id) await api.entities.CaregiverProfile.update(profile.id, { profile_photo: file_url });
                  } catch (err) {} finally { setUploadingPhoto(false); }
                }}
              />
            </label>
          </div>
          <p className="text-xs text-gray-400 mt-2">Tap to change photo</p>
        </div>

        <div className="space-y-4">
          <Field label="Full Name" value={form.full_name} onChange={v => setForm({ ...form, full_name: v })} />
          <Field label="Preferred Name" value={form.preferred_name} onChange={v => setForm({ ...form, preferred_name: v })} placeholder="What should we call you?" />
          <Field label="Email" value={form.email} onChange={v => setForm({ ...form, email: v })} type="email" />
          <Field label="Phone Number" value={form.phone} onChange={v => setForm({ ...form, phone: v })} type="tel" placeholder="(470) 555-1234" />

          <div>
            <label className="text-xs font-bold text-[#2E1A47] mb-1.5 block">Profession</label>
            <select
              value={form.profession}
              onChange={e => setForm({ ...form, profession: e.target.value })}
              className="w-full px-4 py-3 bg-gray-50 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-200 border border-gray-100"
            >
              {['CNA', 'LPN', 'RN', 'PCA', 'CMA', 'Medication Aide', 'Home Health Aide', 'Direct Support Professional', 'Medical Assistant', 'Caregiver'].map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <Field label="Date of Birth" value={form.date_of_birth} onChange={v => setForm({ ...form, date_of_birth: v })} type="date" />
          <Field label="Address" value={form.address} onChange={v => setForm({ ...form, address: v })} placeholder="123 Peachtree St NE" />

          <div className="grid grid-cols-2 gap-3">
            <Field label="City" value={form.city} onChange={v => setForm({ ...form, city: v })} placeholder="Atlanta" />
            <Field label="County" value={form.county} onChange={v => setForm({ ...form, county: v })} placeholder="Fulton" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#2E1A47] mb-1.5 block">State</label>
              <select
                value={form.state}
                onChange={e => setForm({ ...form, state: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-200 border border-gray-100"
              >
                <option value="">Select state…</option>
                {US_STATES.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
              </select>
            </div>
            <Field label="ZIP" value={form.zip} onChange={v => setForm({ ...form, zip: v })} placeholder="30303" />
          </div>

          <div>
            <label className="text-xs font-bold text-[#2E1A47] mb-1.5 block">Bio</label>
            <textarea
              value={form.bio}
              onChange={e => setForm({ ...form, bio: e.target.value })}
              rows={3}
              placeholder="Tell facilities about your experience and specialties..."
              className="w-full px-4 py-3 bg-gray-50 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-200 border border-gray-100 resize-none"
            />
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full mt-6 py-3.5 bg-[#0288D1] text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {saved ? (<><Check className="w-5 h-5" /> Saved!</>) : saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = 'text', placeholder }) {
  return (
    <div>
      <label className="text-xs font-bold text-[#2E1A47] mb-1.5 block">{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-4 py-3 bg-gray-50 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-200 border border-gray-100"
      />
    </div>
  );
}