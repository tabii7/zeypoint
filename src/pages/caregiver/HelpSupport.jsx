import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { ArrowLeft, Search, ChevronRight, MessageCircle, Phone, Mail, FileText, HelpCircle, X, Send, Loader2, CheckCircle2 } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

// ZEYPOINT Support — update this number here if the support line ever changes.
const ZEYPOINT_SUPPORT_PHONE = '+18009397846';
const ZEYPOINT_SUPPORT_PHONE_DISPLAY = '1-800-939-7846';

export default function HelpSupport() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [user, setUser] = useState(null);
  const [modal, setModal] = useState(null);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => { api.auth.me().then(setUser).catch(() => {}); }, []);

  const faqs = FAQS.filter(f => !query || f.question.toLowerCase().includes(query.toLowerCase()));

  function resetForm() { setSubject(''); setMessage(''); setSent(false); }
  function openChat() { navigate('/app/live-chat'); }
  function openReport() { resetForm(); setModal({ mode: 'form', kind: 'report', title: 'Report an Issue', hint: "Tell us what went wrong and we'll look into it." }); }
  function openGuide() { setModal({ mode: 'info', title: 'User Guide', body: GUIDE_TEXT }); }
  function openPolicies() { setModal({ mode: 'info', title: 'Shift Policies', body: POLICY_TEXT }); }
  function openPayment() { navigate('/caregiver/earnings'); }
  function closeModal() { setModal(null); resetForm(); }

  function handleCall() { window.location.href = `tel:${ZEYPOINT_SUPPORT_PHONE}`; }
  function handleEmail() {
    window.location.href = 'mailto:support@zeypoint.com?subject=' + encodeURIComponent('Support Request') + '&body=' + encodeURIComponent('Hi ZEYPOINT Support,\n\n');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    try {
      await api.entities.Notification.create({
        user_id: user?.id || '',
        category: 'System',
        type: 'support_request',
        title: `${modal.title}: ${subject || 'No subject'}`,
        body: message,
      });
      setSent(true);
      toast({ title: 'Message sent', description: 'Our support team will get back to you soon.' });
    } catch (err) {
      toast({ title: 'Could not send', description: err.message || 'Please try again.', variant: 'destructive' });
    } finally {
      setSending(false);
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
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Help & Support</h1>
        <p className="text-sm text-gray-500 mb-4">Get help and view support resources.</p>

        {/* One-tap call ZEYPOINT */}
        <a href={`tel:${ZEYPOINT_SUPPORT_PHONE}`} className="flex items-center gap-3 bg-[#0288D1] rounded-2xl p-4 mb-4 active:scale-[0.99] transition-transform">
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            <Phone className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-white">Call ZEYPOINT Support</p>
            <p className="text-xs text-white/80">Having an issue? Tap to call us right now.</p>
          </div>
          <span className="text-sm font-bold text-white">{ZEYPOINT_SUPPORT_PHONE_DISPLAY}</span>
        </a>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search for help..."
            className="w-full pl-9 pr-4 py-3 bg-gray-100 rounded-xl text-sm focus:outline-none text-gray-700"
          />
        </div>

        {/* Contact options */}
        <h3 className="font-bold text-gray-900 mb-2">Contact Us</h3>
        <div className="grid grid-cols-3 gap-2 mb-4">
          <ContactCard icon={<MessageCircle className="w-5 h-5 text-[#2E1A47]" />} label="Live Chat" sub="Online now" bg="bg-purple-50" onClick={openChat} />
          <ContactCard icon={<Phone className="w-5 h-5 text-[#0288D1]" />} label="Call ZEYPOINT" sub={ZEYPOINT_SUPPORT_PHONE_DISPLAY} bg="bg-blue-50" onClick={handleCall} />
          <ContactCard icon={<Mail className="w-5 h-5 text-[#159447]" />} label="Email" sub="24h reply" bg="bg-green-50" onClick={handleEmail} />
        </div>

        {/* Quick links */}
        <h3 className="font-bold text-gray-900 mb-2">Quick Resources</h3>
        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm mb-4">
          <ActionRow icon={<FileText className="w-4 h-4 text-[#2E1A47]" />} label="User Guide" sub="Learn how to use the app" onClick={openGuide} />
          <ActionRow icon={<HelpCircle className="w-4 h-4 text-[#2E1A47]" />} label="Shift Policies" sub="Cancellation and attendance rules" onClick={openPolicies} />
          <ActionRow icon={<FileText className="w-4 h-4 text-[#2E1A47]" />} label="Payment Guide" sub="How earnings and payouts work" onClick={openPayment} />
          <ActionRow icon={<HelpCircle className="w-4 h-4 text-[#2E1A47]" />} label="Report an Issue" sub="Tell us about a problem" onClick={openReport} />
        </div>

        {/* FAQs */}
        <h3 className="font-bold text-gray-900 mb-2">Frequently Asked Questions</h3>
        <div className="space-y-2 mb-4">
          {faqs.length === 0 && <p className="text-sm text-gray-400 text-center py-4">No results for "{query}".</p>}
          {faqs.map(faq => <FaqItem key={faq.id} faq={faq} />)}
        </div>

        {/* Support banner */}
        <div className="bg-purple-50 rounded-2xl p-4 flex items-start gap-3">
          <span className="text-xl">💬</span>
          <div>
            <p className="text-sm font-bold text-[#2E1A47]">Need More Help?</p>
            <p className="text-xs text-gray-500 mt-0.5">Our support team is available 24/7 to assist you with any questions or concerns.</p>
            <button onClick={openChat} className="mt-3 px-4 py-2 bg-[#2E1A47] text-white text-xs font-bold rounded-xl">Contact Support</button>
          </div>
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4" onClick={closeModal}>
          <div className="bg-white w-full max-w-md rounded-3xl shadow-xl animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-900">{modal.title}</h3>
              <button onClick={closeModal} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"><X className="w-4 h-4 text-gray-500" /></button>
            </div>

            <div className="p-5">
              {modal.mode === 'info' && (
                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{modal.body}</p>
              )}

              {modal.mode === 'form' && !sent && (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <p className="text-sm text-gray-500">{modal.hint}</p>
                  <div>
                    <label className="text-xs font-semibold text-gray-700 mb-1 block">Subject</label>
                    <input
                      value={subject}
                      onChange={e => setSubject(e.target.value)}
                      placeholder="Brief summary"
                      className="w-full px-3 py-2.5 bg-gray-100 rounded-xl text-sm focus:outline-none text-gray-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-700 mb-1 block">Message</label>
                    <textarea
                      value={message}
                      onChange={e => setMessage(e.target.value)}
                      placeholder="Describe your issue or question..."
                      rows={5}
                      required
                      className="w-full px-3 py-2.5 bg-gray-100 rounded-xl text-sm focus:outline-none text-gray-800 resize-none"
                    />
                  </div>
                  <button type="submit" disabled={sending || !message.trim()} className="w-full flex items-center justify-center gap-2 py-3 bg-[#0288D1] text-white text-sm font-bold rounded-xl disabled:opacity-60">
                    {sending ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</> : <><Send className="w-4 h-4" /> Send Message</>}
                  </button>
                </form>
              )}

              {modal.mode === 'form' && sent && (
                <div className="text-center py-6">
                  <div className="w-14 h-14 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle2 className="w-7 h-7 text-[#159447]" />
                  </div>
                  <p className="font-bold text-gray-900 mb-1">Message sent</p>
                  <p className="text-sm text-gray-500">Our support team will get back to you soon.</p>
                  <button onClick={closeModal} className="mt-4 px-6 py-2.5 bg-[#2E1A47] text-white text-sm font-bold rounded-xl">Done</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ContactCard({ icon, label, sub, bg, onClick }) {
  return (
    <button onClick={onClick} className={`${bg} rounded-2xl p-3 text-center active:scale-95 transition-transform`}>
      <div className="flex justify-center mb-1.5">{icon}</div>
      <p className="text-xs font-bold text-gray-900">{label}</p>
      <p className="text-[10px] text-gray-400">{sub}</p>
    </button>
  );
}

function ActionRow({ icon, label, sub, onClick }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 px-4 py-3.5 border-b border-gray-100 last:border-0 text-left active:bg-gray-50">
      <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">{icon}</div>
      <div className="flex-1">
        <p className="text-sm font-semibold text-gray-900">{label}</p>
        <p className="text-xs text-gray-400">{sub}</p>
      </div>
      <ChevronRight className="w-4 h-4 text-gray-300" />
    </button>
  );
}

function FaqItem({ faq }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center gap-3 px-4 py-3.5 text-left">
        <p className="flex-1 text-sm font-semibold text-gray-900">{faq.question}</p>
        <ChevronRight className={`w-4 h-4 text-gray-300 transition-transform ${open ? 'rotate-90' : ''}`} />
      </button>
      {open && (
        <div className="px-4 pb-3.5 text-sm text-gray-500 leading-relaxed border-t border-gray-100 pt-3">
          {faq.answer}
        </div>
      )}
    </div>
  );
}



const GUIDE_TEXT = `Welcome to ZEYPOINT — here's how to get the most out of the app:

• Find Shifts: Browse available shifts near you, tap a shift to view details, and tap "I'm Interested" to apply. Instant-claim shifts assign you immediately.

• My Shifts: Track your upcoming, active, and completed assignments in one place.

• Credentials: Upload your licenses and certifications in the Credential Center. Each document is auto-scanned by our AI for authenticity.

• Payments: View your earnings and payout history under Earnings. Payments process weekly on Fridays.

• Profile: Keep your personal info, profession, and service radius updated so we can match you with the best shifts.

• Notifications: Stay on top of new shift alerts and updates in real time.`;

const POLICY_TEXT = `Shift Policies:

• Cancellation: You can cancel for free up to 4 hours before the shift start time. Late cancellations may affect your reliability score.

• Attendance: Arrive 10 minutes before your scheduled start. No-shows are taken seriously and can result in suspension.

• Clock In/Out: Use the Time Tracking feature to clock in and out accurately. Timesheets must be submitted within 24 hours of shift completion.

• Reliability Score: Based on attendance, punctuality, and last-minute cancellations. A higher score unlocks more premium shifts.

• Conduct: Maintain professional behavior and follow facility-specific instructions at all times.`;

const FAQS = [
  { id: 1, question: 'How do I apply for a shift?', answer: 'Go to Find Shifts, browse available shifts, tap on one to view details, and tap "I\'m Interested" to apply. For instant claim shifts, you\'ll be assigned immediately.' },
  { id: 2, question: 'When do I get paid?', answer: 'Payments are processed weekly every Friday. Earnings from completed shifts become available in your balance within 24-48 hours after the shift ends.' },
  { id: 3, question: 'How do I upload my documents?', answer: 'Go to Profile > Documents & Certificates and tap "Upload New Document". You can upload licenses, certifications, and other required documents.' },
  { id: 4, question: 'What happens if I cancel a shift?', answer: 'You can cancel for free up to 4 hours before the shift start time. Late cancellations may affect your reliability score and future shift assignments.' },
  { id: 5, question: 'How is my rating calculated?', answer: 'Your rating is based on facility feedback after each completed shift, covering professionalism, punctuality, and quality of care.' },
  { id: 6, question: 'How do I update my availability?', answer: 'Go to Profile > Personal Information to update your work preferences, or use the Calendar to set specific dates you are available.' },
];