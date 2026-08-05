import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { ArrowLeft, Copy, Check, Users, Gift, Sparkles, MessageSquare, Mail, Share2, MessageCircle } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
import { toast } from '@/components/ui/use-toast';

const REWARD = 50;
const NAVY = "#2E1A47";
const ORANGE = "#0288D1";

const STEPS = [
  { emoji: '🔗', title: 'Share Your Link', desc: 'Send your unique referral link to friends' },
  { emoji: '✅', title: 'Friend Joins', desc: 'They sign up and create a caregiver profile' },
  { emoji: '💰', title: 'You Both Earn', desc: 'Get $50 when they complete their first shift' },
];

export default function ReferAFriend() {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [me, setMe] = useState(null);
  const [referrals, setReferrals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const u = await api.auth.me();
        setMe(u);
        const list = await api.entities.Referral.filter({ referrer_id: u.id }, '-created_date', 50);
        setReferrals(list || []);
      } catch (e) {
        // ignore
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const referralLink = me?.id ? `${window.location.origin}/login?ref=${me.id}` : '';
  const shareText = `Join me on ZEYPOINT — find meaningful care shifts and earn. Use my link: ${referralLink}`;

  const invited = referrals.length;
  const joined = referrals.filter((r) => r.status === 'joined' || r.status === 'completed').length;
  const earned = referrals.filter((r) => r.status === 'completed').length * REWARD;

  function copyCode() {
    if (!referralLink) return;
    navigator.clipboard?.writeText(referralLink)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => toast({ title: 'Copy failed', description: 'Please copy the link manually' }));
  }

  function share(channel) {
    if (!referralLink) return;
    const text = encodeURIComponent(shareText);
    if (channel === 'sms') window.open(`sms:?&body=${text}`, '_blank');
    else if (channel === 'email') window.open(`mailto:?subject=${encodeURIComponent('Join me on ZEYPOINT')}&body=${text}`, '_blank');
    else if (channel === 'whatsapp') window.open(`https://wa.me/?text=${text}`, '_blank');
    else if (channel === 'more') {
      if (navigator.share) navigator.share({ title: 'ZEYPOINT', text: shareText, url: referralLink }).catch(() => {});
      else copyCode();
    }
  }

  return (
    <div className="bg-white min-h-screen pb-24">
      <div className="px-4 pt-4 pb-4" style={{ backgroundColor: ORANGE }}>
        <div className="flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <ZeypointLogo variant="mobile" tone="light" size={28} to="/app" />
          <div className="w-9" />
        </div>
      </div>

      <div className="px-4 pt-4">
        {/* Hero */}
        <div className="rounded-2xl p-6 text-white text-center mb-4 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #2E1A47, #5A2AA8)' }}>
          <div className="absolute -top-6 -right-6 text-7xl opacity-20">🎁</div>
          <div className="absolute -bottom-4 -left-4 text-6xl opacity-20">🎉</div>
          <div className="text-4xl mb-2">🎁</div>
          <h2 className="text-xl font-bold">Refer a Friend</h2>
          <p className="text-sm text-white/80 mt-1">Earn ${REWARD} for every friend who completes their first shift</p>
        </div>

        {/* How it works */}
        <h3 className="font-bold text-gray-900 mb-2">How It Works</h3>
        <div className="space-y-2 mb-4">
          {STEPS.map((s, i) => (
            <div key={i} className="flex items-start gap-3 border border-gray-100 rounded-2xl p-3 shadow-sm">
              <div className="w-8 h-8 rounded-full bg-purple-50 flex items-center justify-center shrink-0">
                <span className="text-sm font-bold" style={{ color: NAVY }}>{i + 1}</span>
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-900">{s.title}</p>
                <p className="text-xs text-gray-400">{s.desc}</p>
              </div>
              <span className="text-xl">{s.emoji}</span>
            </div>
          ))}
        </div>

        {/* Referral link */}
        <h3 className="font-bold text-gray-900 mb-2">Your Referral Link</h3>
        <div className="border border-gray-100 rounded-2xl p-4 shadow-sm mb-3">
          <div className="flex items-center gap-2 bg-gray-50 rounded-xl p-3">
            <span className="flex-1 text-xs text-gray-700 truncate">{referralLink || 'Loading…'}</span>
            <button
              onClick={copyCode}
              disabled={!referralLink}
              className={`shrink-0 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1 disabled:opacity-50 ${copied ? 'bg-green-100 text-[#159447]' : 'text-white'}`}
              style={!copied ? { backgroundColor: NAVY } : {}}
            >
              {copied ? <><Check className="w-3.5 h-3.5" /> Copied</> : <><Copy className="w-3.5 h-3.5" /> Copy</>}
            </button>
          </div>
          <p className="text-[10px] text-gray-400 mt-2 text-center">Share this link with friends to earn rewards</p>
        </div>

        {/* Share buttons */}
        <div className="grid grid-cols-4 gap-2 mb-4">
          <ShareBtn icon={<MessageSquare className="w-5 h-5" />} label="SMS" onClick={() => share('sms')} />
          <ShareBtn icon={<Mail className="w-5 h-5" />} label="Email" onClick={() => share('email')} />
          <ShareBtn icon={<MessageCircle className="w-5 h-5" />} label="WhatsApp" onClick={() => share('whatsapp')} />
          <ShareBtn icon={<Share2 className="w-5 h-5" />} label="More" onClick={() => share('more')} />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <StatCard icon={<Users className="w-4 h-4" style={{ color: NAVY }} />} value={loading ? '—' : String(invited)} label="Invited" bg="bg-purple-50" />
          <StatCard icon={<Check className="w-4 h-4 text-[#159447]" />} value={loading ? '—' : String(joined)} label="Joined" bg="bg-green-50" />
          <StatCard icon={<Gift className="w-4 h-4" style={{ color: ORANGE }} />} value={loading ? '—' : `$${earned}`} label="Earned" bg="bg-blue-50" />
        </div>

        {/* Recent referrals */}
        <h3 className="font-bold text-gray-900 mb-2">Recent Referrals</h3>
        <div className="border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
          {loading ? (
            <div className="px-4 py-6 text-center text-sm text-gray-400">Loading…</div>
          ) : referrals.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-gray-400">No referrals yet — share your link to start earning!</div>
          ) : referrals.map((r) => (
            <div key={r.id} className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 last:border-0">
              <div className="w-9 h-9 rounded-full bg-purple-50 flex items-center justify-center text-sm font-bold" style={{ color: NAVY }}>
                {(r.referred_name || r.referred_email || '?')[0].toUpperCase()}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-900">{r.referred_name || r.referred_email || 'New referral'}</p>
                <p className="text-xs text-gray-400">{r.created_date ? new Date(r.created_date).toLocaleDateString() : ''}</p>
              </div>
              <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${r.status === 'completed' ? 'bg-green-100 text-[#159447]' : 'bg-amber-100 text-amber-700'}`}>
                {r.status === 'completed' ? 'Completed' : 'Joined'}
              </span>
            </div>
          ))}
        </div>

        {/* Terms */}
        <div className="bg-purple-50 rounded-2xl p-4 flex items-start gap-3 mt-4">
          <Sparkles className="w-5 h-5 shrink-0 mt-0.5" style={{ color: NAVY }} />
          <div>
            <p className="text-xs font-bold" style={{ color: NAVY }}>Reward Details</p>
            <p className="text-xs text-gray-500 mt-0.5">Earn ${REWARD} when your referral completes their first shift, and they get $25 too! Max 10 referrals per month.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ShareBtn({ icon, label, onClick }) {
  return (
    <button onClick={onClick} className="bg-gray-50 rounded-2xl py-3 text-center hover:bg-gray-100 transition-colors">
      <div className="mb-0.5 flex justify-center text-gray-700">{icon}</div>
      <span className="text-[10px] font-semibold text-gray-600">{label}</span>
    </button>
  );
}

function StatCard({ icon, value, label, bg }) {
  return (
    <div className="border border-gray-100 rounded-2xl p-3 text-center shadow-sm">
      <div className={`w-8 h-8 rounded-xl ${bg} flex items-center justify-center mx-auto mb-1`}>{icon}</div>
      <p className="text-lg font-bold text-gray-900">{value}</p>
      <p className="text-[10px] text-gray-400">{label}</p>
    </div>
  );
}