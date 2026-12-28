import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface AiMessageContentProps {
  text: string;
}

const KEYWORD_SET = new Set([
  'const',
  'let',
  'var',
  'function',
  'return',
  'if',
  'else',
  'elif',
  'for',
  'while',
  'import',
  'from',
  'export',
  'default',
  'async',
  'await',
  'try',
  'catch',
  'finally',
  'class',
  'def',
  'print',
  'true',
  'false',
  'True',
  'False',
  'None',
  'null',
  'undefined',
  'new',
  'in',
  'of',
  'and',
  'or',
  'not',
]);

function highlightCodeLine(line: string, lang: string): React.ReactNode[] {
  const isCommentLine =
    line.trimStart().startsWith('//') ||
    (lang.toLowerCase().startsWith('py') && line.trimStart().startsWith('#')) ||
    line.trimStart().startsWith('<!--');
  if (isCommentLine) {
    return [<span key="c" className="text-slate-400 italic">{line}</span>];
  }

  const tokenRegex =
    /(<!--[\s\S]*?-->|\/\/.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|<\/?[a-zA-Z][\w-]*|\/?>|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b)/gm;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let k = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('//') || token.startsWith('<!--')) {
      nodes.push(<span key={k++} className="text-slate-400 italic">{token}</span>);
    } else if (token.startsWith('"') || token.startsWith("'") || token.startsWith('`')) {
      nodes.push(<span key={k++} className="text-emerald-300">{token}</span>);
    } else if (token.startsWith('<') || token === '/>' || token === '>') {
      nodes.push(<span key={k++} className="text-[#38BDF8] font-medium">{token}</span>);
    } else if (/^\d/.test(token)) {
      nodes.push(<span key={k++} className="text-amber-300">{token}</span>);
    } else if (KEYWORD_SET.has(token)) {
      nodes.push(<span key={k++} className="text-[#C4B5FD] font-semibold">{token}</span>);
    } else {
      nodes.push(token);
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }
  return nodes;
}

const CodeBlock: React.FC<{ language: string; code: string }> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const lines = code.replace(/\n$/, '').split('\n');

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-[#1677FF]/35 bg-[#020712]">
      <div className="flex items-center justify-between border-b border-[#1677FF]/25 bg-[#071329] px-3 py-1.5 text-[11px]">
        <span className="font-mono font-semibold uppercase tracking-wide text-[#00E5FF]">
          {language || 'kod'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md border border-[#1677FF]/35 bg-[#050B18] px-2 py-0.5 font-medium text-slate-200 hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              Nusxalandi
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Nusxalash
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 text-xs leading-relaxed font-mono text-slate-100">
        <code>
          {lines.map((line, i) => (
            <span key={i} className="block">
              {highlightCodeLine(line, language)}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
};

function renderInline(text: string): React.ReactNode[] {
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let k = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={k++} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={k++}
          className="rounded border border-[#1677FF]/30 bg-[#0A1935] px-1.5 py-0.5 font-mono text-[12px] text-[#00E5FF]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function renderTextSegment(segment: string, keyPrefix: string): React.ReactNode[] {
  const lines = segment.split('\n');
  const out: React.ReactNode[] = [];

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trimEnd();
    if (!line.trim()) {
      out.push(<div key={`${keyPrefix}-sp-${idx}`} className="h-1.5" />);
      return;
    }
    if (line.startsWith('### ')) {
      out.push(
        <h4
          key={`${keyPrefix}-h3-${idx}`}
          className="mt-3 mb-1 font-display text-sm font-bold text-[#00E5FF]"
        >
          {renderInline(line.slice(4))}
        </h4>,
      );
      return;
    }
    if (line.startsWith('## ')) {
      out.push(
        <h3
          key={`${keyPrefix}-h2-${idx}`}
          className="mt-3 mb-1 font-display text-sm sm:text-base font-bold text-white"
        >
          {renderInline(line.slice(3))}
        </h3>,
      );
      return;
    }
    if (line.startsWith('# ')) {
      out.push(
        <h3
          key={`${keyPrefix}-h1-${idx}`}
          className="mt-3 mb-1 font-display text-base font-extrabold text-white"
        >
          {renderInline(line.slice(2))}
        </h3>,
      );
      return;
    }
    if (/^[-*•]\s+/.test(line.trimStart())) {
      out.push(
        <div key={`${keyPrefix}-li-${idx}`} className="flex items-start gap-2 pl-1">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00E5FF]" />
          <span className="min-w-0 flex-1">{renderInline(line.trimStart().replace(/^[-*•]\s+/, ''))}</span>
        </div>,
      );
      return;
    }
    const olMatch = line.trimStart().match(/^(\d+)\.\s+(.*)$/);
    if (olMatch) {
      out.push(
        <div key={`${keyPrefix}-ol-${idx}`} className="flex items-start gap-2 pl-1">
          <span className="shrink-0 font-mono text-xs font-bold text-[#A78BFA] mt-0.5">
            {olMatch[1]}.
          </span>
          <span className="min-w-0 flex-1">{renderInline(olMatch[2])}</span>
        </div>,
      );
      return;
    }
    out.push(
      <p key={`${keyPrefix}-p-${idx}`} className="leading-relaxed">
        {renderInline(line)}
      </p>,
    );
  });

  return out;
}

export const AiMessageContent: React.FC<AiMessageContentProps> = ({ text }) => {
  const blocks: React.ReactNode[] = [];
  const fenceRegex = /```([\w+-]*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let bIdx = 0;

  while ((match = fenceRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      blocks.push(...renderTextSegment(text.slice(lastIndex, match.index), `seg-${bIdx++}`));
    }
    blocks.push(
      <CodeBlock
        key={`code-${bIdx++}`}
        language={match[1] || ''}
        code={match[2] || ''}
      />,
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    blocks.push(...renderTextSegment(text.slice(lastIndex), `seg-${bIdx++}`));
  }

  return <div className="space-y-1 text-sm leading-relaxed text-slate-100">{blocks}</div>;
};
