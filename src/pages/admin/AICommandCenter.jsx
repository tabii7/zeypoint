import React, { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '@/api/apiClient';
import ReactMarkdown from 'react-markdown';
import {
  Sparkles, Send, Plus, MessageSquare, Loader2, ChevronDown, Trash2,
  MapPin, CalendarClock, Award, Users, FileWarning, TrendingDown, Building2, Clock,
} from 'lucide-react';

const AGENT_NAME = 'ai_command_center';
const STORAGE_KEY = 'zey_ai_active_conversation';

const SUGGESTED = [
  { icon: Award, label: 'Best caregiver for tonight', prompt: "Who is my best caregiver for tonight's open shifts? Rank by attendance, on-time rate, distance, and ratings." },
  { icon: Users, label: 'Highest attendance', prompt: 'Which caregivers have the highest attendance and completion rates right now?' },
  { icon: TrendingDown, label: 'Understaffed facilities', prompt: 'Which facilities are currently understaffed? List open shifts per facility and recommend actions.' },
  { icon: FileWarning, label: 'Docs expiring this week', prompt: 'Which caregiver documents and credentials expire this week? List by caregiver, document, and expiry date.' },
  { icon: MapPin, label: 'Caregivers within 15 miles', prompt: 'Show caregivers within 15 miles of our active facilities.' },
  { icon: CalendarClock, label: 'Predict weekend shortages', prompt: 'Predict weekend staffing shortages. Flag likely gaps and recommend proactive recruiting or retention moves.' },
  { icon: Building2, label: 'Inactive facilities (30 days)', prompt: "Which facilities haven't used us in the last 30 days? List them with last-active dates and a re-engagement plan." },
];

export default function AICommandCenter() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [showList, setShowList] = useState(false);
  const scrollRef = useRef(null);

  const loadList = useCallback(async () => {
    setLoadingList(true);
    try {
      const list = await api.agents.listConversations({ agent_name: AGENT_NAME });
      setConversations(list || []);
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && (list || []).some((c) => c.id === saved)) setActiveId(saved);
      else if (list && list.length) setActiveId(list[0].id);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => { loadList(); }, [loadList]);

  useEffect(() => {
    if (!activeId) { setMessages([]); return; }
    localStorage.setItem(STORAGE_KEY, activeId);
    let cancelled = false;
    const applyMessages = (all) => {
      setMessages(all || []);
      const last = (all || []).slice(-1)[0];
      const streaming = last && last.role === 'assistant' && (!last.content || last.tool_calls?.some((t) => ['pending', 'running', 'in_progress'].includes(t.status)));
      setBusy(!!streaming);
    };
    // Hydrate full history first — subscribe only delivers new events, so a
    // conversation that already finished would otherwise render empty.
    api.agents.getConversation(activeId).then((full) => { if (!cancelled) applyMessages(full.messages); }).catch(() => {});
    const unsubscribe = api.agents.subscribeToConversation(activeId, (data) => { if (!cancelled) applyMessages(data.messages); });
    return () => { cancelled = true; unsubscribe(); };
  }, [activeId]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const newConversation = async () => {
    try {
      const c = await api.agents.createConversation({ agent_name: AGENT_NAME, metadata: { name: 'New Command Center session' } });
      await loadList();
      setActiveId(c.id);
      setShowList(false);
    } catch (e) { /* ignore */ }
  };

  const send = async (text) => {
    const content = (text || input).trim();
    if (!content || busy) return;
    setInput('');
    setBusy(true);
    try {
      let conv = (conversations.find((c) => c.id === activeId));
      if (!conv) {
        conv = await api.agents.createConversation({ agent_name: AGENT_NAME, metadata: { name: content.slice(0, 40) } });
        setActiveId(conv.id);
        await loadList();
      } else if ((conv.metadata?.name || '').startsWith('New Command Center')) {
        api.agents.updateConversation(conv.id, { metadata: { name: content.slice(0, 40) } }).catch(() => {});
      }
      await api.agents.addMessage(conv, { role: 'user', content });
    } catch (e) {
      setBusy(false);
    }
  };

  const activeConv = conversations.find((c) => c.id === activeId);

  return (
    <div className="min-h-full flex flex-col bg-[#f8f9fb]">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#1a1a4a] via-[#2E1A47] to-[#0288D1] px-5 lg:px-8 py-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center"><Sparkles className="w-5 h-5 text-[#4FC3F7]" /></div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">AI Command Center</h1>
            <p className="text-white/70 text-xs">Ask anything across staffing, compliance & operations — answers in seconds.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowList((v) => !v)} className="lg:hidden p-2 rounded-lg bg-white/10 hover:bg-white/20"><MessageSquare className="w-4 h-4" /></button>
          <button onClick={newConversation} className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-semibold">
            <Plus className="w-4 h-4" /> New
          </button>
        </div>
      </div>

      <div className="flex-1 flex max-w-7xl mx-auto w-full min-h-0">
        {/* Conversation list */}
        <aside className={`${showList ? 'block' : 'hidden'} lg:block w-64 shrink-0 border-r border-[#E6E8EF] bg-white overflow-y-auto zey-no-scrollbar`}>
          <div className="p-3">
            <p className="text-[10px] font-bold tracking-wider text-[#9AA0A6] px-2 mb-2">SESSIONS</p>
            {loadingList ? (
              <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-[#9AA0A6]" /></div>
            ) : conversations.length === 0 ? (
              <p className="text-xs text-[#9AA0A6] px-2 py-3">No sessions yet. Start asking.</p>
            ) : (
              conversations.map((c) => (
                <button key={c.id} onClick={() => { setActiveId(c.id); setShowList(false); }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg mb-1 text-sm ${c.id === activeId ? 'bg-[#E1F5FE] text-[#0288D1] font-semibold' : 'text-[#3C4350] hover:bg-[#F4F5F8]'}`}>
                  <span className="line-clamp-2">{c.metadata?.name || 'Untitled session'}</span>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Chat */}
        <section className="flex-1 flex flex-col min-w-0 min-h-0">
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 lg:px-6 py-5 zey-no-scrollbar">
            {messages.length === 0 ? (
              <div className="max-w-2xl mx-auto">
                <div className="text-center mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#2E1A47] to-[#0288D1] flex items-center justify-center mx-auto mb-3"><Sparkles className="w-7 h-7 text-white" /></div>
                  <h2 className="text-lg font-bold text-[#172033]">What do you need to know?</h2>
                  <p className="text-sm text-[#667085] mt-1">I read your live platform data — shifts, caregivers, credentials, facilities, attendance — and give grounded answers, reports, and recommendations.</p>
                </div>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {SUGGESTED.map((s) => (
                    <button key={s.label} onClick={() => send(s.prompt)}
                      className="flex items-center gap-3 p-3 bg-white border border-[#E6E8EF] rounded-xl text-left hover:border-[#0288D1] hover:shadow-sm transition-all">
                      <div className="w-9 h-9 rounded-lg bg-[#F7F5FB] flex items-center justify-center shrink-0"><s.icon className="w-4.5 h-4.5 text-[#2E1A47]" /></div>
                      <span className="text-sm font-medium text-[#3C4350]">{s.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="max-w-3xl mx-auto space-y-4">
                {messages.map((m, i) => <MessageBubble key={i} message={m} />)}
                {busy && messages[messages.length - 1]?.role === 'user' && (
                  <div className="flex items-center gap-2 text-sm text-[#9AA0A6]"><Loader2 className="w-4 h-4 animate-spin" /> Analyzing platform data…</div>
                )}
              </div>
            )}
          </div>

          {/* Composer */}
          <div className="border-t border-[#E6E8EF] bg-white px-4 lg:px-6 py-3">
            <div className="max-w-3xl mx-auto flex items-end gap-2">
              <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
                rows={1} placeholder="Ask: Who's my best caregiver for tonight?"
                className="flex-1 resize-none px-4 py-3 text-sm rounded-xl border border-[#E6E8EF] focus:border-[#0288D1] focus:ring-0 outline-none max-h-32" />
              <button onClick={() => send()} disabled={busy || !input.trim()}
                className="w-11 h-11 rounded-xl bg-[#0288D1] hover:bg-[#0277BD] text-white flex items-center justify-center disabled:opacity-50 shrink-0">
                {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] ${isUser ? 'order-2' : ''}`}>
        {message.content && (
          isUser ? (
            <div className="bg-[#0288D1] text-white rounded-2xl rounded-br-md px-4 py-2.5 text-sm">{message.content}</div>
          ) : (
            <div className="bg-white border border-[#E6E8EF] rounded-2xl rounded-bl-md px-4 py-3 prose prose-sm max-w-none prose-headings:text-[#172033] prose-headings:font-bold prose-strong:text-[#172033] prose-li:my-0.5 prose-table:text-sm prose-th:bg-[#F4F5F8] prose-th:px-2 prose-th:py-1.5 prose-td:px-2 prose-td:py-1.5 prose-th:border prose-td:border prose-border-[#E6E8EF]">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          )
        )}
        {message.tool_calls?.map((tc, idx) => <ToolCallChip key={idx} toolCall={tc} />)}
      </div>
    </div>
  );
}

function ToolCallChip({ toolCall }) {
  const [open, setOpen] = useState(false);
  const status = toolCall.status;
  const failed = status === 'failed' || status === 'error';
  const running = ['pending', 'running', 'in_progress'].includes(status);
  let parsed = toolCall.results;
  if (typeof parsed === 'string') { try { parsed = JSON.parse(parsed); } catch { /* keep raw */ } }
  const proj = toolCall.display_projection || {};
  const hideDetails = proj.hide_details && proj.details_redacted;
  const label = running ? (proj.active_label || 'Reading data…') : failed ? (proj.error_label || 'Failed') : (proj.label || `Read ${toolCall.name || 'data'}`);
  if (hideDetails) {
    return <div className="mt-1.5 text-[11px] text-[#9AA0A6] flex items-center gap-1.5">{running ? <Loader2 className="w-3 h-3 animate-spin" /> : failed ? <Trash2 className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}{label}</div>;
  }
  return (
    <div className="mt-1.5 text-[11px]">
      <button onClick={() => setOpen((v) => !v)} className="flex items-center gap-1.5 text-[#9AA0A6] hover:text-[#3C4350]">
        {running ? <Loader2 className="w-3 h-3 animate-spin" /> : failed ? <Trash2 className="w-3 h-3 text-red-500" /> : <Sparkles className="w-3 h-3 text-[#0288D1]" />}
        <span>{label}</span>
        <ChevronDown className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-1 ml-5 space-y-1">
          {toolCall.arguments_string && (
            <div><span className="font-semibold text-[#667085]">Query:</span><pre className="bg-[#F4F5F8] rounded p-1.5 overflow-x-auto zey-no-scrollbar mt-0.5 text-[10px]">{toolCall.arguments_string}</pre></div>
          )}
          {parsed != null && (
            <div><span className="font-semibold text-[#667085]">Result:</span><pre className="bg-[#F4F5F8] rounded p-1.5 overflow-x-auto zey-no-scrollbar mt-0.5 text-[10px] max-h-40">{typeof parsed === 'string' ? parsed : JSON.stringify(parsed, null, 2)}</pre></div>
          )}
        </div>
      )}
    </div>
  );
}