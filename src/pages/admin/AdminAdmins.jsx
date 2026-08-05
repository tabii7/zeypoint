import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, UserPlus, Shield, Mail } from 'lucide-react';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';

export default function AdminAdmins() {
  const { toast } = useToast();
  const [admins, setAdmins] = useState(null);
  const [email, setEmail] = useState('');
  const [inviting, setInviting] = useState(false);

  useEffect(() => { load(); }, []);
  async function load() {
    try {
      const all = await api.entities.User.list();
      setAdmins(all.filter(u => u.role === 'admin'));
    } catch { setAdmins([]); }
  }

  async function invite(e) {
    e.preventDefault();
    if (!email.trim()) return;
    setInviting(true);
    try {
      await api.users.inviteUser(email.trim(), 'admin');
      toast({ title: 'Invitation sent', description: `${email} has been invited as an admin.` });
      setEmail('');
      load();
    } catch (err) {
      toast({ title: 'Invite failed', description: err.message, variant: 'destructive' });
    } finally { setInviting(false); }
  }

  return (
    <div>
      <AdminPageHeader title="Manage Admins" subtitle="Invite and manage administrator accounts" />
      <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-bold text-gray-900 text-sm mb-4 flex items-center gap-2"><UserPlus className="w-4 h-4 text-[#6366f1]" /> Invite Admin</h3>
          <form onSubmit={invite} className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-gray-700 mb-1 block">Email Address</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="admin@example.com"
                className="w-full px-3 py-2 bg-gray-100 rounded-lg text-sm focus:outline-none" />
            </div>
            <button type="submit" disabled={inviting || !email.trim()}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#6366f1] text-white text-sm font-bold rounded-lg disabled:opacity-60">
              {inviting ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</> : <><Mail className="w-4 h-4" /> Send Invitation</>}
            </button>
            <p className="text-[11px] text-gray-400">The invitee will receive an email to join ZEYPOINT as an admin.</p>
          </form>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 lg:col-span-2">
          <h3 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-2"><Shield className="w-4 h-4 text-[#0288D1]" /> Current Admins ({admins?.length || 0})</h3>
          {!admins ? (
            <div className="text-center py-8 text-gray-400"><Loader2 className="w-5 h-5 animate-spin inline" /></div>
          ) : admins.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No admins found</p>
          ) : (
            <div className="space-y-2">
              {admins.map(a => (
                <div key={a.id} className="flex items-center gap-3 p-3 border border-gray-100 rounded-lg">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#6366f1] to-[#0288D1] flex items-center justify-center text-white font-bold">
                    {a.full_name?.[0] || 'A'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900">{a.full_name || 'Unnamed'}</p>
                    <p className="text-xs text-gray-500 truncate">{a.email}</p>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 capitalize">{a.role}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}