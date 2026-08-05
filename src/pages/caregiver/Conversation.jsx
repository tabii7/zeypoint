import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { ArrowLeft, Send, Paperclip, MoreVertical, Phone, Video } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

export default function Conversation() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [thread, setThread] = useState(null);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!id) { setLoading(false); return; }
    api.entities.ShiftApplication.get(id)
      .then(app => {
        setThread(app);
        // Build a conversation from the application lifecycle
        const msgs = [];
        if (app.applied_at) {
          msgs.push({ id: 'm1', sender: 'me', body: `I've applied for the ${app.position || 'shift'} on ${app.shift_date ? new Date(app.shift_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}.`, time: fmt(app.applied_at) });
        }
        if (app.application_status === 'shortlisted') {
          msgs.push({ id: 'm2', sender: 'them', body: `Hi! Your application for the ${app.position || ''} shift has been shortlisted. We're reviewing and will confirm shortly.`, time: 'Recently' });
        } else if (app.application_status === 'assigned') {
          msgs.push({ id: 'm2', sender: 'them', body: `Great news! You've been assigned to the ${app.position || ''} shift on ${app.shift_date ? new Date(app.shift_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}. Please arrive 10 minutes early.`, time: 'Recently' });
        } else if (app.application_status === 'declined') {
          msgs.push({ id: 'm2', sender: 'them', body: `Thank you for your interest. Unfortunately this shift has been filled. We'll notify you of similar opportunities.`, time: 'Recently' });
        } else if (app.application_status === 'applied') {
          msgs.push({ id: 'm2', sender: 'them', body: `Thanks for applying! We've received your application for the ${app.position || ''} shift and will review it shortly.`, time: 'Recently' });
        }
        setMessages(msgs);
      })
      .catch(() => setThread(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages]);

  function send() {
    if (!draft.trim()) return;
    setMessages([...messages, { id: Date.now(), sender: 'me', body: draft, time: 'Now' }]);
    setDraft('');
  }

  const threadName = thread?.facility_name || 'Conversation';

  return (
    <div className="bg-white flex flex-col min-h-screen">
      {/* Header */}
      <div className="bg-[#0288D1] px-4 pt-4 pb-3">
        <div className="flex items-center justify-between mb-2">
          <button onClick={() => navigate('/app/messages')} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <ZeypointLogo to="/app" size={26} />
          <button className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
            <MoreVertical className="w-5 h-5 text-white" />
          </button>
        </div>
        {/* Thread info */}
        <div className="flex items-center gap-3 mt-1">
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white text-lg">🏠</div>
          <div className="flex-1">
            <p className="text-white font-bold text-sm truncate">{threadName}</p>
            <p className="text-white/70 text-xs flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-300 rounded-full" /> {thread?.application_status ? `Status: ${thread.application_status}` : 'Active now'}
            </p>
          </div>
          <button className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
            <Phone className="w-4 h-4 text-white" />
          </button>
          <button className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
            <Video className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-gray-50" style={{ maxHeight: 'calc(100vh - 200px)' }}>
        {loading ? (
          <div className="text-center py-10 text-gray-400 text-sm">Loading conversation...</div>
        ) : messages.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-3xl mb-2">💬</p>
            <p className="text-sm font-semibold text-gray-700">No messages yet</p>
            <p className="text-xs text-gray-400 mt-1">Start the conversation by sending a message below.</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-center">
              <span className="text-[10px] text-gray-400 bg-white px-3 py-1 rounded-full border border-gray-100">Today</span>
            </div>
            {messages.map(m => (
              <div key={m.id} className={`flex ${m.sender === 'me' ? 'justify-end' : 'justify-start'}`}>
                {m.sender !== 'me' && (
                  <div className="w-7 h-7 rounded-full bg-purple-100 flex items-center justify-center text-sm shrink-0 mr-2">🏠</div>
                )}
                <div className={`max-w-[75%] px-3.5 py-2.5 rounded-2xl text-sm ${
                  m.sender === 'me'
                    ? 'bg-[#0288D1] text-white rounded-br-md'
                    : 'bg-white text-gray-800 rounded-bl-md border border-gray-100 shadow-sm'
                }`}>
                  {m.body}
                  <p className={`text-[9px] mt-1 ${m.sender === 'me' ? 'text-white/60' : 'text-gray-400'}`}>{m.time}</p>
                </div>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Input bar */}
      <div className="border-t border-gray-100 px-4 py-3 flex items-center gap-2 bg-white">
        <button className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
          <Paperclip className="w-4 h-4 text-gray-500" />
        </button>
        <input
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
          placeholder="Type a message..."
          className="flex-1 px-4 py-2.5 bg-gray-100 rounded-full text-sm focus:outline-none text-gray-700"
        />
        <button onClick={send} className="w-10 h-10 rounded-full bg-[#0288D1] flex items-center justify-center shrink-0">
          <Send className="w-4 h-4 text-white" />
        </button>
      </div>
    </div>
  );
}

function fmt(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}