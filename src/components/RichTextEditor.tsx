import React, { useEffect, useRef, useState } from 'react';
import { Bold, Code, Heading2, Italic, Link2, List } from 'lucide-react';
import { sanitizeRichHtml, sanitizeUrl } from '../utils/sanitize';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({ value, onChange }) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastEmittedRef = useRef<string | null>(null);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkError, setLinkError] = useState<string | null>(null);

  const emitChange = (rawHtml: string) => {
    const clean = sanitizeRichHtml(rawHtml);
    lastEmittedRef.current = clean;
    onChange(clean);
  };

  useEffect(() => {
    const clean = sanitizeRichHtml(value || '<p></p>');
    if (lastEmittedRef.current === clean) return;
    if (editorRef.current && document.activeElement === editorRef.current) {
      return;
    }
    if (editorRef.current && editorRef.current.innerHTML !== clean) {
      editorRef.current.innerHTML = clean || '<p></p>';
    }
  }, [value]);

  const exec = (command: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    if (editorRef.current) {
      emitChange(editorRef.current.innerHTML);
    }
  };

  const handleApplyLink = (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    const safe = sanitizeUrl(linkUrl);
    if (!safe) {
      setLinkError("Faqat https:// yoki http:// manzillar ruxsat etiladi.");
      return;
    }
    setLinkError(null);
    exec('createLink', safe);
    setLinkUrl('https://');
    setShowLinkInput(false);
  };

  return (
    <div className="overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 px-2 py-1.5">
        <button
          type="button"
          onClick={() => exec('bold')}
          title="Qalin (Bold)"
          className="rounded p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
        >
          <Bold className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('italic')}
          title="Kursiv (Italic)"
          className="rounded p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
        >
          <Italic className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('formatBlock', '<h3>')}
          title="Kichik sarlavha"
          className="rounded p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
        >
          <Heading2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('insertUnorderedList')}
          title="Ro'yxat"
          className="rounded p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
        >
          <List className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('formatBlock', '<pre>')}
          title="Kod bloki"
          className="rounded p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
        >
          <Code className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setShowLinkInput((prev) => !prev);
            setLinkError(null);
          }}
          title="Havola qo'shish"
          className="rounded p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
        >
          <Link2 className="h-4 w-4" />
        </button>
      </div>
      {showLinkInput && (
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2.5 py-2">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                handleApplyLink();
              }
            }}
            placeholder="https://example.uz"
            className="flex-1 min-w-[160px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs text-slate-900 dark:text-white"
          />
          <button
            type="button"
            onClick={() => handleApplyLink()}
            className="rounded bg-[#1677FF] px-3 py-1 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
          >
            Qo‘shish
          </button>
          <button
            type="button"
            onClick={() => {
              setShowLinkInput(false);
              setLinkError(null);
            }}
            className="text-xs text-slate-500 hover:underline"
          >
            Bekor
          </button>
          {linkError && <p className="w-full text-[11px] text-red-500">{linkError}</p>}
        </div>
      )}
      <div
        ref={editorRef}
        contentEditable
        onInput={(e) => emitChange((e.currentTarget as HTMLDivElement).innerHTML)}
        className="min-h-[160px] max-h-[320px] overflow-y-auto p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none [&_h3]:text-base [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5"
      />
    </div>
  );
};
