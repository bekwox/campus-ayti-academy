import React, { useEffect, useMemo, useState } from 'react';
import { Newspaper, X } from 'lucide-react';
import type { NewsArticle } from '../types/campus';
import { sanitizeRichHtml, sanitizeUrl } from '../utils/sanitize';

interface NewsDetailModalProps {
  article: NewsArticle | null;
  onClose: () => void;
}

export const NewsDetailModal: React.FC<NewsDetailModalProps> = ({ article, onClose }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [article?.id, article?.coverImage]);

  const safeHtml = useMemo(
    () => (article ? sanitizeRichHtml(article.contentHtml) : ''),
    [article],
  );

  if (!article) return null;

  const safeCoverImage = article.coverImage ? sanitizeUrl(article.coverImage) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-xs">
      <article className="my-8 w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-2xl">
        <div className="relative h-60 w-full bg-slate-900">
          {safeCoverImage && !imgFailed ? (
            <img
              src={safeCoverImage}
              alt={article.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0A1628] to-[#1E3A8A]">
              <Newspaper className="h-12 w-12 text-blue-300" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="absolute right-4 top-4 rounded-lg bg-slate-950/60 p-2 text-white hover:bg-slate-950/80"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="absolute bottom-4 left-6 right-6">
            <div className="flex items-center gap-2 text-xs text-blue-200">
              <span>{article.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{article.publishedAt}</span>
              <span aria-hidden="true">·</span>
              <span>{article.author}</span>
            </div>
            <h2 className="mt-1 text-xl sm:text-2xl font-bold text-white leading-snug">
              {article.title}
            </h2>
          </div>
        </div>

        <div className="p-6">
          <p className="text-base font-medium text-slate-700 dark:text-slate-300">
            {article.summary}
          </p>
          <div
            className="mt-5 space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-slate-900 dark:[&_h2]:text-white [&_h3]:mt-3 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-slate-900 dark:[&_h3]:text-white [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-blue-600 [&_a]:underline [&_pre]:rounded-lg [&_pre]:bg-slate-900 [&_pre]:p-3 [&_pre]:text-slate-100 [&_pre]:overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />
        </div>
      </article>
    </div>
  );
};
