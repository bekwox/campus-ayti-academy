import React, { useEffect, useState } from 'react';
import { AlertTriangle, Bot, Bug, Code2, Send, Sparkles, Trash2, X } from 'lucide-react';
import { apiRequest } from '../services/api';

interface ChatMessage {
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
  'Dasturlash',
  'HTML/CSS',
  'JavaScript',
  "Sun'iy intellekt",
  'Robototexnika',
  'Grafik dizayn',
];

const STARTER_PROMPTS: Record<AiMode, string[]> = {
  tutor: [
    "HTML va CSS yordamida Flexbox qanday ishlaydi?",
    "JavaScript-da async/await va Promise farqini tushuntiring",
    "Sun'iy intellektda neyron tarmoq nima?",
  ],
  'explain-error': [
    'Kodimdagi xatoni toping va qanday tuzatishni tushuntiring',
    'Nega CSS dizayn responsiv chiqmayapti?',
  ],
  practice: [
    'JavaScript DOM bo‘yicha 2 ta amaliy mashq bering',
    'HTML va CSS card yasash uchun kichik vazifa bering',
  ],
};

export const AIAssistantDrawer: React.FC<AIAssistantDrawerProps> = ({
  open,
  initialCode,
  onClose,
}) => {
  const [mode, setMode] = useState<AiMode>('tutor');
  const [topic, setTopic] = useState<string>('Dasturlash');
  const [codeContext, setCodeContext] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: "Assalomu alaykum! Men CAMPUS AYTI ACADEMY AI o'quv yordamchisiman. Savollarga javob berish, kod xatolarini tekshirish va amaliy mashqlar yaratishda yordam beraman.",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [aiStatusMsg, setAiStatusMsg] = useState<string | null>(null);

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

  if (!open) return null;

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

    setError(null);
    const nextMessages: ChatMessage[] = [...messages, { role: 'user', text: query }];
    setMessages(nextMessages);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const data = await apiRequest<{ reply: string }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: query,
          history: messages.slice(1),
          mode,
          topic,
          codeContext: mode === 'explain-error' && codeContext.trim() ? codeContext : undefined,
        }),
      });
      setMessages([...nextMessages, { role: 'model', text: data.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI bilan bogʻlanishda xatolik.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 dark:border-[#1677FF]/35 bg-white dark:bg-[#071329] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1677FF]/25 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1677FF] text-white">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                CAMPUS AYTI ACADEMY AI
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#00E5FF]">
                O‘zbek tilida AI mentor · Kod tekshiruv · Mashqlar
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setMessages([messages[0]]);
                setError(null);
              }}
              title="Suhbatni tozalash"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-[#050B18]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Yopish"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-[#050B18]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mode & Topic Bar */}
        <div className="border-b border-slate-200 dark:border-[#1677FF]/20 bg-slate-50 dark:bg-[#050B18]/70 px-4 py-3 space-y-2.5">
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'tutor' as const, label: 'Savol-javob', icon: <Bot className="h-3.5 w-3.5" /> },
              { id: 'explain-error' as const, label: 'Xatoni tekshirish', icon: <Bug className="h-3.5 w-3.5" /> },
              { id: 'practice' as const, label: 'Mashq yaratish', icon: <Sparkles className="h-3.5 w-3.5" /> },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                  mode === m.id
                    ? 'bg-[#1677FF] text-white'
                    : 'border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] text-slate-700 dark:text-slate-300 hover:border-[#00E5FF]'
                }`}
              >
                {m.icon}
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {TOPIC_OPTIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTopic(item)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  topic === item
                    ? 'bg-[#00E5FF]/15 text-[#1677FF] dark:text-[#00E5FF] border border-[#00E5FF]/50'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {mode === 'explain-error' && (
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 font-medium">
                  <Code2 className="h-3 w-3 text-[#00E5FF]" />
                  Kod konteksti (ixtiyoriy)
                </span>
                {codeContext && (
                  <button
                    type="button"
                    onClick={() => setCodeContext('')}
                    className="text-red-500 hover:underline"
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
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] p-2 font-mono text-[11px] text-slate-900 dark:text-[#00E5FF] focus:border-[#00E5FF] focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {aiConfigured === false && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/35 p-3.5 text-xs text-amber-800 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">AI xizmati sozlanmagan</p>
                <p className="mt-0.5 leading-relaxed">
                  {aiStatusMsg ||
                    "AI javob berishi uchun server muhitida GEMINI_API_KEY (Settings > Secrets) sozlanishi kerak."}
                </p>
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#1677FF] text-white'
                    : 'border border-slate-200 dark:border-[#1677FF]/30 bg-slate-50 dark:bg-[#050B18] text-slate-800 dark:text-slate-100'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/30 bg-slate-50 dark:bg-[#050B18] px-4 py-3 text-sm text-slate-500 dark:text-[#00E5FF]">
                Javob tayyorlanmoqda...
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/50 p-3 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
        </div>

        {/* Footer Input */}
        <div className="border-t border-slate-200 dark:border-[#1677FF]/25 p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {STARTER_PROMPTS[mode].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="rounded-md border border-slate-200 dark:border-[#1677FF]/30 bg-slate-50 dark:bg-[#050B18] px-2.5 py-1 text-xs text-slate-700 dark:text-slate-300 hover:border-[#00E5FF] hover:text-[#1677FF] dark:hover:text-[#00E5FF] transition-colors text-left"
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
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Savolingizni yozing..."
              className="flex-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#1677FF] text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50 transition-colors shrink-0"
              aria-label="Yuborish"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
