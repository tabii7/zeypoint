import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { ArrowLeft, Send, Loader2, Headset, Sparkles } from 'lucide-react';

const SYSTEM_CONTEXT = `You are ZEYPOINT Support, a friendly AI assistant for caregivers on the ZEYPOINT healthcare staffing app. Answer concisely and helpfully in 2-4 short sentences. ZEYPOINT connects nurses/caregivers with facilities for open shifts. Key facts: find shifts via "Find Shifts"; apply with "I'm Interested"; instant-claim shifts assign immediately; payments process weekly on Fridays (available 24-48h after a shift ends); documents are uploaded in Profile > Documents & Certificates and auto-scanned for authenticity; you can cancel free up to 4 hours before a shift start; ratings are based on facility feedback; availability is set in Profile > Personal Information or the Calendar. If you don't know something, suggest the user escalate to a human agent.`;

const SUGGESTIONS = ['How do I get paid?', 'How do I upload my documents?', 'Can I cancel a shift?'];

export default function LiveChat() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [messages, setMessages] = useState([{ role: 'bot', text: "Hi! I'm the ZEYPOINT support assistant. How can I help you today?" }]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, thinking]);

  async function ask(text) {
    const transcript = [...messages, { role: 'user', text }].map(m => `${m.role === 'user' ? 'User' : 'Support'}: ${m.text}`).join('\n');
    setMessages(prev => [...prev, { role: 'user', text }]);
    setInput('');
    setThinking(true);
    try {
      const res = await api.integrations.Core.InvokeLLM({
        prompt: `${SYSTEM_CONTEXT}\n\nConversation so far:\n${transcript}\n\nReply as ZEYPOINT Support to the user's latest message.`,
      });
      const reply = typeof res === 'string' ? res : (res?.response || res?.text || "I'm sorry, I couldn't process that. Could you rephrase?");
      setMessages(prev => [...prev, { role: 'bot', text: reply }]);
    } catch {
      setMessages(prev => [...prev, { role: 'bot', text: "I'm having trouble connecting right now. Please try again or escalate to a human agent below." }]);
    } finally { setThinking(false); }
  }

  function send(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || thinking) return;
    ask(text);
  }

  async function escalate() {
    try {
      const me = await api.auth.me().catch(() => null);
      const lastUser = [...messages].reverse().find(m => m.role === 'user');
      await api.entities.Notification.create({
        user_id: me?.id || '',
        category: 'System',
        type: 'support_request',
        title: 'Live chat escalation',
        body: lastUser?.text || 'Escalated from live chat',
      });
      toast({ title: 'Escalated to our team', description: "We'll follow up with you shortly." });
    } catch (e) {
      toast({ title: 'Could not escalate', description: e.message, variant: 'destructive' });
    }
  }

  const showSuggestions = messages.length === 1 && !thinking;

  return (
    <div className="flex flex-col h-[calc(100dvh-68px)] bg-white">
      {/* Header */}
      <div className="bg-[#0288D1] px-4 pt-4 pb-4 flex items-center justify-between shrink-0">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><Headset className="w-5 h-5 text-white" /></div>
          <div>
            <div className="text-white font-extrabold text-sm leading-none">Live Chat</div>
            <div className="text-white/70 text-[10px] mt-0.5 flex items-center gap-1"><span className="w-1.5 h-1.5 bg-green-300 rounded-full" /> Online</div>
          </div>
        </div>
        <div className="w-9" />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-gray-50">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-line ${m.role === 'user' ? 'bg-[#0288D1] text-white rounded-br-md' : 'bg-white border border-gray-200 text-gray-800 rounded-bl-md shadow-sm'}`}>
              {m.text}
            </div>
          </div>
        ))}
        {thinking && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" />
                <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '0.15s' }} />
                <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Suggestions */}
      {showSuggestions && (
        <div className="px-4 pb-2 flex gap-2 overflow-x-auto zey-no-scrollbar shrink-0">
          {SUGGESTIONS.map(s => (
            <button key={s} onClick={() => ask(s)} className="shrink-0 text-xs font-medium px-3 py-2 bg-purple-50 text-[#2E1A47] rounded-full border border-purple-100 active:scale-95">
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Escalate */}
      <button onClick={escalate} className="flex items-center justify-center gap-2 text-xs font-semibold text-[#2E1A47] py-2 shrink-0 border-t border-gray-100">
        <Sparkles className="w-3.5 h-3.5" /> Talk to a human agent
      </button>

      {/* Input */}
      <form onSubmit={send} className="px-4 py-3 border-t border-gray-100 flex items-center gap-2 shrink-0">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 px-4 py-3 bg-gray-100 rounded-full text-sm focus:outline-none text-gray-800"
        />
        <button type="submit" disabled={!input.trim() || thinking} className="w-11 h-11 rounded-full bg-[#0288D1] flex items-center justify-center disabled:opacity-50 shrink-0">
          {thinking ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <Send className="w-5 h-5 text-white" />}
        </button>
      </form>
    </div>
  );
}