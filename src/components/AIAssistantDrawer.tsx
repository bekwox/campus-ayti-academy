import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Bug,
  Code2,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { AiMessageContent } from './AiMessageContent';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

type AiMode = 'tutor' | 'explain-error' | 'practice';

interface AIAssistantDrawerProps {
  open: boolean;
  initialCode?: string;
  onClose: () => void;
}

const TOPIC_OPTIONS = [
  'HTML/CSS',
  'JavaScript',
  'Python',
  "Sun'iy intellekt",
  'Robototexnika',
  'Grafik dizayn',
];

const STARTER_PROMPTS: Record<AiMode, string[]> = {
  tutor: [
    'HTML va CSS da Flexbox qanday ishlaydi?',
    'Python da for siklini misol bilan tushuntiring',
    'JavaScript da async/await va Promise farqi nima?',
  ],
  'explain-error': [
    'Kodimdagi xatoni toping va qanday tuzatishni tushuntiring',
    'Nega CSS dizayn telefonlarda buzilmoqda?',
  ],
  practice: [
    'HTML va CSS da zamonaviy karta yasash mashqi bering',
    'Python bo‘yicha 2 ta boshlang‘ich mashq bering',
  ],
};

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'model',
  text:
    "Assalomu alaykum! Men **CAMPUS AYTI ACADEMY AI** ustoziman.\n\nQuyidagilarda yordam bera olaman:\n- **HTML, CSS, JavaScript va Python** ni bosqichma-bosqich o‘rgatish\n- Kod xatolarini topish va tushuntirish\n- **Sun’iy intellekt, Robototexnika va Grafik dizayn** bo‘yicha maslahatlar",
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const AIAssistantDrawer: React.FC<AIAssistantDrawerProps> = ({
  open,
  initialCode,
  onClose,
}) => {
  const [mode, setMode] = useState<AiMode>('tutor');
  const [topic, setTopic] = useState<string>('HTML/CSS');
  const [codeContext, setCodeContext] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [aiStatusMsg, setAiStatusMsg] = useState<string | null>(null);

  const inFlightRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!open) return;
    apiRequest<{ configured: boolean; message?: string }>('/api/ai/status')
      .then((res) => {
        setAiConfigured(res.configured);
        setAiStatusMsg(res.configured ? null : res.message || null);
      })
      .catch(() => {
        setAiConfigured(null);
      });
    if (initialCode && initialCode.trim()) {
      setMode('explain-error');
      setTopic('HTML/CSS');
      setCodeContext(initialCode);
      setInput('Coding Lab kodimni tekshirib, xato yoki yaxshilash bo‘yicha maslahat bering.');
    }
  }, [open, initialCode]);

  useEffect(() => {
    if (!open) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading, error, open]);

  if (!open) return null;

  const sendMessage = async (textToSend?: string, isRetry = false) => {
    if (inFlightRef.current || loading) return;
    const query = (textToSend ?? input).trim();
    if (!query) return;

    inFlightRef.current = true;
    setError(null);
    setFailedPrompt(null);
    setLoading(true);

    // Avoid duplicating user message on retry
    const baseHistory = isRetry ? messages.slice(0, -1) : messages;
    const nextMessages: ChatMessage[] = isRetry
      ? messages
      : [...messages, { id: makeId('usr'), role: 'user', text: query }];

    if (!isRetry) {
      setMessages(nextMessages);
      if (!textToSend) setInput('');
    }

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    try {
      const data = await apiRequest<{ reply: string }>('/api/ai/chat', {
        method: 'POST',
        timeoutMs: 40000,
        body: JSON.stringify({
          message: query,
          history: baseHistory.slice(1).map((m) => ({ role: m.role, text: m.text })),
          mode,
          topic,
          codeContext: mode === 'explain-error' && codeContext.trim() ? codeContext : undefined,
        }),
      });
      setMessages([...nextMessages, { id: makeId('ai'), role: 'model', text: data.reply }]);
      setAiConfigured(true);
      setAiStatusMsg(null);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "AI bilan bog‘lanishda xatolik. Internet aloqasini tekshirib, qayta urinib ko‘ring.";
      setError(msg);
      setFailedPrompt(query);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#020612]/75 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-xl flex-col border-l border-[#1677FF]/35 bg-[#050E22] text-white shadow-[0_0_60px_-10px_rgba(22,119,255,0.4)]">
        {/* Top gradient hairline */}
        <div className="h-[2px] w-full shrink-0 bg-gradient-to-r from-[#1677FF] via-[#00E5FF] to-[#8B5CF6]" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1677FF]/25 bg-[#040B1A] px-4 sm:px-5 py-3.5 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1677FF] via-[#00A8FF] to-[#7C3AED] text-white shadow-[0_0_20px_-4px_rgba(0,229,255,0.65)]">
              <Bot className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm sm:text-base font-extrabold text-white">
                CAMPUS AYTI ACADEMY AI
              </h2>
              <p className="truncate text-[11px] sm:text-xs text-[#00E5FF]">
                O‘zbek tilida AI ustoz · Kod tahlil · Mashqlar
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setMessages([WELCOME_MESSAGE]);
                setError(null);
                setFailedPrompt(null);
              }}
              title="Suhbatni tozalash"
              aria-label="Suhbatni tozalash"
              className="rounded-xl p-2 text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-40 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Yopish"
              className="rounded-xl p-2 text-slate-400 hover:bg-white/5 hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mode & Topic Bar */}
        <div className="border-b border-[#1677FF]/20 bg-[#030916] px-4 py-3 space-y-2.5 shrink-0">
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'tutor' as const, label: 'Savol-javob', icon: <Bot className="h-3.5 w-3.5" /> },
              { id: 'explain-error' as const, label: 'Xatoni topish', icon: <Bug className="h-3.5 w-3.5" /> },
              { id: 'practice' as const, label: 'Mashqlar', icon: <Sparkles className="h-3.5 w-3.5" /> },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                disabled={loading}
                onClick={() => setMode(m.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] sm:text-xs font-semibold transition-all disabled:opacity-50 ${
                  mode === m.id
                    ? 'bg-gradient-to-r from-[#1677FF] to-[#00B4FF] text-white shadow-[0_0_16px_-6px_rgba(0,229,255,0.7)]'
                    : 'border border-[#1677FF]/25 bg-[#071329] text-slate-300 hover:border-[#00E5FF]/60 hover:text-white'
                }`}
              >
                {m.icon}
                <span className="truncate">{m.label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {TOPIC_OPTIONS.map((item) => (
              <button
                key={item}
                type="button"
                disabled={loading}
                onClick={() => setTopic(item)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors disabled:opacity-50 ${
                  topic === item
                    ? 'border border-[#00E5FF]/60 bg-[#00E5FF]/15 text-[#00E5FF]'
                    : 'border border-transparent bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {mode === 'explain-error' && (
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Code2 className="h-3.5 w-3.5 text-[#00E5FF]" />
                  Kod konteksti (ixtiyoriy)
                </span>
                {codeContext && (
                  <button
                    type="button"
                    onClick={() => setCodeContext('')}
                    className="text-red-400 hover:underline"
                  >
                    Tozalash
                  </button>
                )}
              </div>
              <textarea
                rows={3}
                value={codeContext}
                onChange={(e) => setCodeContext(e.target.value)}
                placeholder="HTML/CSS/JS yoki Python kodingizni shu yerga joylashtiring..."
                className="mt-1.5 w-full rounded-xl border border-[#1677FF]/35 bg-[#020712] p-2.5 font-mono text-[11px] text-[#00E5FF] placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 sm:px-5 py-5">
          {aiConfigured === false && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-950/40 p-3.5 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <p className="font-semibold">AI xizmati hozircha sozlanmagan</p>
                <p className="mt-0.5 leading-relaxed">
                  {aiStatusMsg ||
                    'AI javob berishi uchun server muhitida GEMINI_API_KEY sozlanishi kerak.'}
                </p>
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'user' ? (
                <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-gradient-to-br from-[#1677FF] to-[#0095E8] px-4 py-3 text-sm leading-relaxed text-white shadow-[0_8px_24px_-12px_rgba(22,119,255,0.85)] whitespace-pre-wrap break-words">
                  {msg.text}
                </div>
              ) : (
                <div className="w-full max-w-[94%] rounded-2xl rounded-bl-sm border border-[#1677FF]/30 bg-[#030916] px-4 py-3.5 shadow-sm">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#00E5FF]">
                    <Bot className="h-3 w-3 text-[#A78BFA]" />
                    CAMPUS AI Ustoz
                  </div>
                  <AiMessageContent text={msg.text} />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2.5 rounded-2xl rounded-bl-sm border border-[#1677FF]/30 bg-[#030916] px-4 py-3 text-xs sm:text-sm text-[#00E5FF]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Javob tayyorlanmoqda</span>
                <span className="inline-flex gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#00E5FF] [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#38BDF8] [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#A78BFA]" />
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-950/50 p-3.5 text-xs text-red-200 space-y-2.5">
              <p className="leading-relaxed">{error}</p>
              {failedPrompt && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => sendMessage(failedPrompt, true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/50 bg-red-900/40 px-3 py-1.5 font-semibold text-white hover:bg-red-800/50 disabled:opacity-50 transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Qayta yuborish
                </button>
              )}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Footer Input */}
        <div className="border-t border-[#1677FF]/25 bg-[#040B1A] p-3.5 sm:p-4 space-y-2.5 shrink-0">
          <div className="flex flex-wrap gap-1.5">
            {STARTER_PROMPTS[mode].map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(prompt)}
                className="rounded-lg border border-[#1677FF]/30 bg-[#071329] px-2.5 py-1 text-[11px] text-slate-300 hover:border-[#00E5FF] hover:text-[#00E5FF] disabled:opacity-40 transition-colors text-left"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-end gap-2"
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              disabled={loading}
              onChange={handleTextareaChange}
              onKeyDown={handleKeyDown}
              placeholder="Savolingizni yozing... (Enter — yuborish, Shift+Enter — yangi qator)"
              className="max-h-30 min-h-[42px] flex-1 resize-none rounded-xl border border-[#1677FF]/35 bg-[#030916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/20 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1677FF] to-[#7C3AED] text-white shadow-[0_0_20px_-6px_rgba(22,119,255,0.8)] hover:brightness-110 disabled:opacity-40 transition-all"
              aria-label="Yuborish"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
