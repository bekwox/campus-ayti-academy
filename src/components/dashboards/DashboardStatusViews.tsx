import React from 'react';
import { AlertTriangle, Loader2, LogOut, RefreshCw } from 'lucide-react';

interface DashboardLoadingViewProps {
  message: string;
}

export const DashboardLoadingView: React.FC<DashboardLoadingViewProps> = ({ message }) => {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 dark:border-[#1677FF]/35 bg-white dark:bg-[#071329] p-10 text-center shadow-lg">
        <Loader2 className="h-8 w-8 animate-spin text-[#1677FF] dark:text-[#00E5FF]" />
        <p className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-white">
          {message}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Ma’lumotlar va ruxsatlar tekshirilmoqda...
        </p>
      </div>
    </div>
  );
};

interface DashboardErrorViewProps {
  panelName: string;
  error: string;
  errorStatus?: number | null;
  onRetry: () => void;
  onLogout?: () => void;
}

export const DashboardErrorView: React.FC<DashboardErrorViewProps> = ({
  panelName,
  error,
  errorStatus,
  onRetry,
  onLogout,
}) => {
  const isAuthError = errorStatus === 401 || errorStatus === 403;
  const heading =
    errorStatus === 401
      ? 'Sessiya muddati tugagan yoki tasdiqlanmadi'
      : errorStatus === 403
        ? 'Ushbu bo‘limga kirish ruxsati tasdiqlanmadi'
        : `${panelName} ma’lumotlarini yuklab bo‘lmadi`;

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <div className="rounded-2xl border border-red-300 dark:border-red-900/70 bg-white dark:bg-[#071329] p-8 shadow-xl">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="flex-1 space-y-2">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {heading}
            </h2>
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAuthError
                ? "Iltimos, qayta urinib ko‘ring yoki hisobdan chiqib qaytadan tizimga kiring."
                : "Server yoki ma’lumotlar bazasi bilan aloqani tekshirib, qayta urinib ko‘ring."}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200 dark:border-[#1677FF]/20 pt-5">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1677FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Qayta urinish
          </button>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-red-400 hover:text-red-500 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Hisobdan chiqish
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
