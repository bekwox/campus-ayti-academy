import React, { useMemo, useState } from 'react';
import { Bot, Code2, Play, RotateCcw, Save, Sparkles } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { ProjectCategory } from '../types/campus';

interface ChallengePreset {
  id: string;
  title: string;
  difficulty: "Boshlang'ich" | "O'rta";
  description: string;
  html: string;
  css: string;
  js: string;
}

const CHALLENGES: ChallengePreset[] = [
  {
    id: 'chl-card',
    title: '1-mashq: Cyber Profil Kartasi',
    difficulty: "Boshlang'ich",
    description:
      'HTML va CSS yordamida shaxsiy IT karta yarating va tugma bosilganda salomlashuv chiqaring.',
    html: `<div class="card">
  <span class="tag">CAMPUS AYTI ACADEMY</span>
  <h1>Salom, Dasturchi!</h1>
  <p>Bu mening ilk interaktiv web sahifam.</p>
  <button id="helloBtn">Sinab ko'rish</button>
  <p id="status"></p>
</div>`,
    css: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #050B18;
  font-family: system-ui, sans-serif;
  color: #ffffff;
}
.card {
  width: min(360px, 90vw);
  padding: 28px;
  border-radius: 16px;
  background: #071329;
  border: 1px solid rgba(0, 229, 255, 0.45);
  box-shadow: 0 0 32px rgba(22, 119, 255, 0.25);
  text-align: center;
}
.tag {
  font-size: 11px;
  letter-spacing: 0.08em;
  color: #00E5FF;
  font-weight: 700;
}
button {
  margin-top: 12px;
  padding: 10px 20px;
  border: 0;
  border-radius: 8px;
  background: #1677FF;
  color: #fff;
  font-weight: 600;
  cursor: pointer;
}
button:hover {
  background: #00E5FF;
  color: #050B18;
}`,
    js: `const btn = document.getElementById('helloBtn');
const statusEl = document.getElementById('status');
let count = 0;
btn.addEventListener('click', () => {
  count += 1;
  statusEl.textContent = 'Ajoyib! Tugma ' + count + ' marta bosildi.';
});`,
  },
  {
    id: 'chl-calc',
    title: '2-mashq: JavaScript Hisoblagich',
    difficulty: "O'rta",
    description:
      'Ikki sonni qo‘shadigan kichik interaktiv kalkulyator funksiyasini yozing va natijani ekranga chiqaring.',
    html: `<div class="box">
  <h2>Tezkor Kalkulyator</h2>
  <div class="row">
    <input id="a" type="number" value="12" />
    <span>+</span>
    <input id="b" type="number" value="8" />
  </div>
  <button id="calcBtn">Hisoblash</button>
  <p id="res">Natija: 20</p>
</div>`,
    css: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #050B18;
  color: #fff;
  font-family: system-ui, sans-serif;
}
.box {
  padding: 24px;
  border-radius: 14px;
  border: 1px solid #1677FF;
  background: #071329;
  text-align: center;
}
.row {
  display: flex;
  align-items: center;
  gap: 10px;
  justify-content: center;
  margin: 14px 0;
}
input {
  width: 72px;
  padding: 8px;
  border-radius: 8px;
  border: 1px solid #1677FF;
  background: #050B18;
  color: #00E5FF;
  text-align: center;
  font-size: 16px;
}
button {
  padding: 9px 18px;
  border-radius: 8px;
  border: 0;
  background: #00E5FF;
  color: #050B18;
  font-weight: 700;
  cursor: pointer;
}`,
    js: `document.getElementById('calcBtn').addEventListener('click', () => {
  const a = Number(document.getElementById('a').value || 0);
  const b = Number(document.getElementById('b').value || 0);
  document.getElementById('res').textContent = 'Natija: ' + (a + b);
});`,
  },
  {
    id: 'chl-todo',
    title: '3-mashq: Mini Vazifalar Ro‘yxati',
    difficulty: "O'rta",
    description:
      'DOM bilan ishlash: foydalanuvchi kiritgan vazifani ro‘yxatga dinamik tarzda qo‘shing.',
    html: `<div class="wrap">
  <h2>Bugungi Reja</h2>
  <div class="form">
    <input id="taskInput" placeholder="Yangi vazifa..." />
    <button id="addBtn">Qo'shish</button>
  </div>
  <ul id="list"></ul>
</div>`,
    css: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #050B18;
  color: #fff;
  font-family: system-ui, sans-serif;
}
.wrap {
  width: min(360px, 90vw);
  padding: 22px;
  border-radius: 14px;
  background: #071329;
  border: 1px solid rgba(0, 229, 255, 0.35);
}
.form { display: flex; gap: 8px; }
input {
  flex: 1;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid #1677FF;
  background: #050B18;
  color: #fff;
}
button {
  padding: 8px 14px;
  border-radius: 8px;
  border: 0;
  background: #1677FF;
  color: #fff;
  cursor: pointer;
}
ul { padding-left: 18px; margin-top: 14px; }
li { margin-bottom: 6px; color: #00E5FF; }`,
    js: `const input = document.getElementById('taskInput');
const list = document.getElementById('list');
document.getElementById('addBtn').addEventListener('click', () => {
  if (!input.value.trim()) return;
  const li = document.createElement('li');
  li.textContent = input.value.trim();
  list.appendChild(li);
  input.value = '';
});`,
  },
];

interface CodingLabProps {
  canSaveToPortfolio?: boolean;
  onSavedProject?: () => void;
  onAskAIHelp?: (codeSummary: string) => void;
}

export const CodingLab: React.FC<CodingLabProps> = ({
  canSaveToPortfolio = false,
  onSavedProject,
  onAskAIHelp,
}) => {
  const [selectedChallenge, setSelectedChallenge] = useState<ChallengePreset>(CHALLENGES[0]);
  const [activeLang, setActiveLang] = useState<'html' | 'css' | 'js'>('html');
  const [htmlCode, setHtmlCode] = useState(CHALLENGES[0].html);
  const [cssCode, setCssCode] = useState(CHALLENGES[0].css);
  const [jsCode, setJsCode] = useState(CHALLENGES[0].js);
  const [runNonce, setRunNonce] = useState(1);

  const [saveOpen, setSaveOpen] = useState(false);
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projCategory, setProjCategory] = useState<ProjectCategory>('JavaScript');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const srcDoc = useMemo(() => {
    const safeCss = cssCode.replace(/<\/style/gi, '<\\/style');
    const safeHtml = htmlCode.replace(/<script\b[\s\S]*?<\/script>/gi, '');
    const safeJs = jsCode.replace(/<\/script/gi, '<\\/script');
    return `<!doctype html>
<html lang="uz">
<head>
<meta charset="UTF-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src https: data:;" />
<style>${safeCss}</style>
</head>
<body>
${safeHtml}
<script>
try {
${safeJs}
} catch (err) {
  const p = document.createElement('pre');
  p.style.cssText = 'position:fixed;bottom:8px;left:8px;right:8px;background:#450a0a;color:#fecaca;padding:8px 12px;border-radius:8px;font-size:12px;margin:0;';
  p.textContent = 'JS Xato: ' + (err && err.message ? err.message : String(err));
  document.body.appendChild(p);
}
<\/script>
</body>
</html>`;
  }, [htmlCode, cssCode, jsCode, runNonce]);

  const loadPreset = (preset: ChallengePreset) => {
    setSelectedChallenge(preset);
    setHtmlCode(preset.html);
    setCssCode(preset.css);
    setJsCode(preset.js);
    setRunNonce((n) => n + 1);
  };

  const handleReset = () => {
    loadPreset(selectedChallenge);
    setNotice('Kod boshlang‘ich holatga qaytarildi.');
    setTimeout(() => setNotice(null), 2500);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await apiRequest('/api/student/projects', {
        method: 'POST',
        body: JSON.stringify({
          title: projTitle,
          description: projDesc,
          category: projCategory,
          htmlCode,
          cssCode,
          jsCode,
          isPublic: true,
        }),
      });
      setSaveOpen(false);
      setProjTitle('');
      setProjDesc('');
      setNotice('Loyiha portfoliongizga va ommaviy ko‘rgazmaga saqlandi!');
      onSavedProject?.();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Saqlashda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const currentValue = activeLang === 'html' ? htmlCode : activeLang === 'css' ? cssCode : jsCode;
  const setCurrentValue = (val: string) => {
    if (activeLang === 'html') setHtmlCode(val);
    else if (activeLang === 'css') setCssCode(val);
    else setJsCode(val);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 dark:border-[#00E5FF]/35 bg-white dark:bg-[#071329]/95 p-5 cyber-glow-border">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1677FF]/15 text-[#1677FF] dark:text-[#00E5FF]">
              <Code2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                CAMPUS Coding Lab
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                HTML, CSS va JavaScript kodlarni xavfsiz muhitda yozing, sinab ko‘ring va saqlang
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRunNonce((n) => n + 1)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1677FF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors"
            >
              <Play className="h-3.5 w-3.5" />
              Ishga tushirish
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#00E5FF]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Tiklash
            </button>
            {onAskAIHelp && (
              <button
                type="button"
                onClick={() =>
                  onAskAIHelp(
                    `HTML:\n${htmlCode}\n\nCSS:\n${cssCode}\n\nJS:\n${jsCode}`,
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#00E5FF]/40 bg-[#050B18] px-3 py-2 text-xs font-semibold text-[#00E5FF] hover:bg-[#00E5FF]/15"
              >
                <Bot className="h-3.5 w-3.5" />
                AI bilan tekshirish
              </button>
            )}
            {canSaveToPortfolio && (
              <button
                type="button"
                onClick={() => setSaveOpen(!saveOpen)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Save className="h-3.5 w-3.5" />
                Loyihani saqlash
              </button>
            )}
          </div>
        </div>

        {/* Beginner Exercises Selector */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 dark:border-[#1677FF]/20 pt-4">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-[#00E5FF]">
            <Sparkles className="h-3.5 w-3.5" />
            Amaliy mashqlar:
          </span>
          {CHALLENGES.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => loadPreset(ch)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedChallenge.id === ch.id
                  ? 'bg-[#1677FF] text-white'
                  : 'border border-slate-200 dark:border-[#1677FF]/30 bg-slate-50 dark:bg-[#050B18] text-slate-700 dark:text-slate-300 hover:border-[#00E5FF]'
              }`}
            >
              {ch.title}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Vazifa ({selectedChallenge.difficulty}): {selectedChallenge.description}
        </p>

        {notice && (
          <div className="mt-3 rounded-lg border border-[#00E5FF]/40 bg-[#050B18] px-3 py-2 text-xs text-[#00E5FF]">
            {notice}
          </div>
        )}

        {saveOpen && (
          <form
            onSubmit={handleSaveProject}
            className="mt-4 grid gap-3 rounded-xl border border-emerald-500/40 bg-slate-50 dark:bg-[#050B18] p-4 sm:grid-cols-3"
          >
            <input
              type="text"
              required
              value={projTitle}
              onChange={(e) => setProjTitle(e.target.value)}
              placeholder="Loyiha nomi"
              className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-3 py-2 text-xs"
            />
            <select
              value={projCategory}
              onChange={(e) => setProjCategory(e.target.value as ProjectCategory)}
              className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-3 py-2 text-xs"
            >
              <option value="HTML">HTML</option>
              <option value="CSS">CSS</option>
              <option value="JavaScript">JavaScript</option>
            </select>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                placeholder="Qisqa tavsif"
                className="flex-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {saving ? '...' : 'Saqlash'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Split IDE Editor & Live Sandboxed Preview */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1677FF]/35 bg-[#050B18]">
          <div className="flex items-center justify-between border-b border-[#1677FF]/25 bg-[#071329] px-4 py-2">
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'html', label: 'index.html' },
                  { id: 'css', label: 'style.css' },
                  { id: 'js', label: 'script.js' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveLang(tab.id)}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                    activeLang === tab.id
                      ? 'bg-[#1677FF] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="font-mono text-[11px] text-[#00E5FF]">UTF-8</span>
          </div>

          <textarea
            value={currentValue}
            onChange={(e) => setCurrentValue(e.target.value)}
            spellCheck={false}
            rows={16}
            className="h-[380px] w-full resize-none bg-[#050B18] p-4 font-mono text-xs leading-6 text-slate-100 focus:outline-none"
          />
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-[#00E5FF]/35 bg-white dark:bg-[#071329]">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1677FF]/25 px-4 py-2.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-[#00E5FF]">
              Jonli natija (Sandboxed Preview)
            </span>
            <span className="font-mono text-[11px] text-slate-500">sandbox="allow-scripts"</span>
          </div>
          <iframe
            key={runNonce}
            title="CAMPUS Coding Lab Preview"
            sandbox="allow-scripts"
            srcDoc={srcDoc}
            className="h-[380px] w-full bg-[#050B18]"
          />
        </div>
      </div>
    </div>
  );
};
