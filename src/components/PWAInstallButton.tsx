import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'secondary';
  showFallbackInfo?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'secondary',
  showFallbackInfo = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const btnClass =
    variant === 'primary'
      ? 'inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0'
      : 'inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0';

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={btnClass}>
        <Download className="h-4 w-4" />
        Android ilovani o'rnatish
      </button>
    );
  }

  if (isIOS || showFallbackInfo) {
    return (
      <>
        <button type="button" onClick={() => setShowGuide(true)} className={btnClass}>
          <Smartphone className="h-4 w-4" />
          Mobil ilova (PWA)
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                    CAMPUS AYTI ACADEMY ilovasini o'rnatish
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    Qurilmangizga qarab quyidagi usuldan foydalaning:
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Yopish"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                  <p className="font-semibold text-slate-900 dark:text-white">Android (Chrome / Edge)</p>
                  <p className="mt-1">
                    Brauzer menyusidan (⋮) <strong>"Ilovani o'rnatish"</strong> yoki{' '}
                    <strong>"Bosh ekranga qo'shish"</strong> bandini bosing.
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                  <p className="font-semibold text-slate-900 dark:text-white">iPhone / iPad (Safari)</p>
                  <p className="mt-1">
                    Pastki paneldagi <strong>Ulashish (Share)</strong> tugmasini bosing va{' '}
                    <strong>"Bosh ekranga qo'shish"</strong> ni tanlang.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                Tushunarli
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg">
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>Oflayn rejim — keshlangan ma'lumotlar ko'rsatilmoqda</span>
    </div>
  );
};
