import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Download,
  ExternalLink,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  useOnlineStatus,
  usePWAInstall,
  type InstallUnsupportedReason,
} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'secondary' | 'compact';
  className?: string;
}

function getReasonExplanation(
  reason: InstallUnsupportedReason,
  swReady: boolean,
  lastOutcome: 'accepted' | 'dismissed' | null,
): { title: string; body: string } {
  if (lastOutcome === 'dismissed') {
    return {
      title: 'Avtomatik o‘rnatish bekor qilindi',
      body: 'Siz o‘rnatish oynasini yopdingiz. Brauzer qoidasiga ko‘ra, endi ilovani brauzer menyusi orqali o‘rnatishingiz mumkin.',
    };
  }

  switch (reason) {
    case 'iframe':
      return {
        title: 'Sayt ko‘rish oynasi (iframe) ichida ochilgan',
        body: 'Brauzer xavfsizlik qoidasiga ko‘ra, avtomatik «Ilovani o‘rnatish» oynasi faqat sayt alohida brauzer oynasida ochilganda ishlaydi.',
      };
    case 'in_app_browser':
      return {
        title: 'Ilova ichidagi brauzer qo‘llab-quvvatlamaydi',
        body: 'Telegram, Instagram yoki Facebook ichidagi brauzer PWA o‘rnatishga ruxsat bermaydi. Havolani Android’da Google Chrome, iPhone’da Safari brauzerida oching.',
      };
    case 'ios_safari':
      return {
        title: 'iPhone / iPad Safari talabi',
        body: 'Apple iOS tizimida avtomatik o‘rnatish tugmasi mavjud emas — ilova Safari’ning «Bosh ekranga qo‘shish» funksiyasi orqali o‘rnatiladi.',
      };
    case 'ios_other_browser':
      return {
        title: 'iPhone’da faqat Safari orqali o‘rnatiladi',
        body: 'Hozir boshqa iOS brauzeridan foydalanmoqdasiz. iPhone’da bosh ekranga ilova sifatida qo‘shish uchun ushbu manzilni Safari brauzerida oching.',
      };
    case 'insecure_context':
      return {
        title: 'Xavfsiz HTTPS ulanish talab qilinadi',
        body: 'Brauzer PWA ilovani faqat himoyalangan HTTPS manzilda o‘rnatishga ruxsat beradi.',
      };
    case 'unsupported_browser':
      return {
        title: 'Ushbu brauzer avtomatik o‘rnatishni qo‘llab-quvvatlamaydi',
        body: 'Sizning brauzeringiz PWA’ni to‘g‘ridan-to‘g‘ri o‘rnatish oynasini qo‘llab-quvvatlamaydi. Android’da Google Chrome (yoki Edge), kompyuterda Chrome/Edge, iPhone’da Safari’dan foydalaning.',
      };
    case 'android_manual':
      return {
        title: 'Chrome avtomatik taklifi hali faollashmadi',
        body: !swReady
          ? 'Oflayn xizmat (Service Worker) yuklanmoqda yoki saytga kirishda cheklov bor. Sahifani bir marta yangilang yoki Chrome menyusi (⋮) orqali o‘rnating.'
          : 'Ilova qurilmangizda allaqachon o‘rnatilgan bo‘lishi, avval rad etilgan bo‘lishi yoki Chrome hali avtomatik taklifni bermagan bo‘lishi mumkin. Chrome menyusi (⋮) orqali hozir o‘rnatishingiz mumkin.',
      };
    default:
      return {
        title: 'Avtomatik o‘rnatish oynasi mavjud emas',
        body: 'Ushbu brauzerda avtomatik o‘rnatish signali kelmadi (ilova o‘rnatilgan bo‘lishi yoki brauzer qo‘lda o‘rnatishni talab qilishi mumkin). Quyidagi ko‘rsatma orqali o‘rnating.',
      };
  }
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'secondary',
  className = '',
}) => {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isAndroid,
    isSafari,
    isIframe,
    swReady,
    lastOutcome,
    unsupportedReason,
    install,
  } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (!showGuide || typeof window === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowGuide(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuide]);

  // Never show reinstall button once installed / running in standalone mode
  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      setInstalling(true);
      const result = await install();
      setInstalling(false);
      if (result === 'accepted') {
        setShowGuide(false);
        return;
      }
      if (result === 'unavailable') {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const baseClass =
    variant === 'primary'
      ? 'inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#1677FF] to-[#00C8FF] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-[0_0_18px_rgba(0,229,255,0.4)] hover:brightness-110 transition-all whitespace-nowrap shrink-0'
      : variant === 'compact'
        ? 'inline-flex items-center justify-center gap-1.5 rounded-full border border-[#00E5FF]/45 bg-[#071329]/90 px-3 py-1.5 text-xs font-semibold text-white hover:border-[#00E5FF] transition-colors whitespace-nowrap shrink-0'
        : 'inline-flex items-center justify-center gap-2 rounded-lg border border-[#1677FF]/40 bg-[#071329] px-3.5 py-1.5 text-xs font-medium text-slate-100 hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors whitespace-nowrap shrink-0';

  const buttonLabel = installing ? 'O‘rnatilmoqda...' : 'Ilovani o‘rnatish';
  const explanation = getReasonExplanation(unsupportedReason, swReady, lastOutcome);
  const currentHref = typeof window !== 'undefined' ? window.location.href : '/';

  const modalContent =
    showGuide && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="campus-pwa-modal-title"
            className="fixed inset-0 z-[95] flex items-center justify-center bg-[#020612]/80 p-4 backdrop-blur-md"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl border border-[#00E5FF]/35 bg-[#071329] p-5 sm:p-6 text-white shadow-[0_0_45px_rgba(22,119,255,0.28)] max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/pwa-192x192.png"
                    alt="CAMPUS AYTI ACADEMY"
                    className="h-12 w-12 rounded-xl border border-[#00E5FF]/40 bg-white object-contain p-0.5 shrink-0"
                  />
                  <div>
                    <h3
                      id="campus-pwa-modal-title"
                      className="font-display text-base sm:text-lg font-bold text-white"
                    >
                      CAMPUS AYTI ACADEMY ilovasi
                    </h3>
                    <p className="text-xs text-slate-300">
                      Telefoningiz bosh ekraniga to‘liq ilova sifatida o‘rnating
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Yopish"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {!isInstallable && (
                <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-100">
                  <p className="font-semibold flex items-center gap-1.5 text-amber-300">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {explanation.title}
                  </p>
                  <p className="mt-1 leading-relaxed text-amber-100/90">{explanation.body}</p>
                  {isIframe && (
                    <a
                      href={currentHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300 transition-colors"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Alohida brauzer oynasida ochish
                    </a>
                  )}
                </div>
              )}

              <div className="mt-4 space-y-3 text-xs sm:text-sm">
                {/* iPhone / iPad Safari Guide */}
                <div
                  className={`rounded-xl border p-3.5 ${
                    isIOS
                      ? 'border-[#00E5FF]/60 bg-[#0B1E3D]'
                      : 'border-[#1677FF]/30 bg-[#050B18]/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-white">iPhone / iPad (Safari)</p>
                    {isIOS && (
                      <span className="rounded bg-[#00E5FF]/15 px-2 py-0.5 text-[11px] font-semibold text-[#00E5FF]">
                        Sizning qurilmangiz
                      </span>
                    )}
                  </div>

                  {isIOS && !isSafari && (
                    <p className="mt-1.5 text-xs text-amber-300">
                      iPhone’da ilova sifatida qo‘shish uchun sahifani <strong>Safari</strong> brauzerida oching.
                    </p>
                  )}

                  <ol className="mt-2.5 space-y-2 text-xs text-slate-200">
                    <li className="flex items-center gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1677FF]/30 text-[11px] font-bold text-[#00E5FF]">
                        1
                      </span>
                      <span className="flex items-center gap-1.5 flex-wrap">
                        Pastki paneldagi <Share className="inline h-3.5 w-3.5 text-[#00E5FF]" />{' '}
                        <strong>Ulashish (Share)</strong> tugmasini bosing
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1677FF]/30 text-[11px] font-bold text-[#00E5FF]">
                        2
                      </span>
                      <span className="flex items-center gap-1.5 flex-wrap">
                        Ro‘yxatdan <PlusSquare className="inline h-3.5 w-3.5 text-[#00E5FF]" />{' '}
                        <strong>&ldquo;Bosh ekranga qo‘shish&rdquo; (Add to Home Screen)</strong> ni tanlang
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1677FF]/30 text-[11px] font-bold text-[#00E5FF]">
                        3
                      </span>
                      <span>
                        Yuqori o‘ng burchakdagi <strong>&ldquo;Qo‘shish&rdquo; (Add)</strong> tugmasini bosing
                      </span>
                    </li>
                  </ol>
                </div>

                {/* Android Chrome Guide / Direct Install */}
                <div
                  className={`rounded-xl border p-3.5 ${
                    isAndroid
                      ? 'border-[#00E5FF]/60 bg-[#0B1E3D]'
                      : 'border-[#1677FF]/30 bg-[#050B18]/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-white">Android (Google Chrome / Edge)</p>
                    {isAndroid && (
                      <span className="rounded bg-[#00E5FF]/15 px-2 py-0.5 text-[11px] font-semibold text-[#00E5FF]">
                        Sizning qurilmangiz
                      </span>
                    )}
                  </div>

                  {isInstallable ? (
                    <button
                      type="button"
                      onClick={handleInstallClick}
                      className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#1677FF] to-[#00C8FF] py-2 text-xs font-semibold text-white hover:brightness-110"
                    >
                      <Download className="h-4 w-4" />
                      Hozir o‘rnatish
                    </button>
                  ) : (
                    <ol className="mt-2.5 space-y-2 text-xs text-slate-200">
                      <li className="flex items-center gap-2.5">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1677FF]/30 text-[11px] font-bold text-[#00E5FF]">
                          1
                        </span>
                        <span className="flex items-center gap-1 flex-wrap">
                          Yuqori o‘ngdagi <MoreVertical className="inline h-3.5 w-3.5 text-[#00E5FF]" />{' '}
                          <strong>Chrome menyusini</strong> oching
                        </span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1677FF]/30 text-[11px] font-bold text-[#00E5FF]">
                          2
                        </span>
                        <span>
                          <strong>&ldquo;Ilovani o‘rnatish&rdquo;</strong> yoki{' '}
                          <strong>&ldquo;Bosh ekranga qo‘shish&rdquo;</strong> bandini bosing
                        </span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1677FF]/30 text-[11px] font-bold text-[#00E5FF]">
                          3
                        </span>
                        <span>Tasdiqlang — ilova alohida to‘liq oynada ochiladi</span>
                      </li>
                    </ol>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1677FF]/25 bg-[#050B18]/70 px-3 py-2 text-[11px] text-slate-300">
                <span>Manifest: Tayyor</span>
                <span>Offline SW: {swReady ? 'Faol' : 'Kutilmoqda'}</span>
                <span>Prompt: {isInstallable ? 'Tayyor' : 'Cheklangan'}</span>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowGuide(false);
                }}
                className="mt-4 w-full rounded-xl border border-[#1677FF]/45 bg-[#0B1E3D] py-2.5 text-sm font-semibold text-white hover:border-[#00E5FF] transition-colors"
              >
                Tushunarli
              </button>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        disabled={installing}
        className={`${baseClass} ${className}`.trim()}
      >
        {isInstallable ? (
          <Download className="h-4 w-4 shrink-0" />
        ) : (
          <Smartphone className="h-4 w-4 shrink-0 text-[#00E5FF]" />
        )}
        <span>{buttonLabel}</span>
      </button>

      {modalContent}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [wasOffline, setWasOffline] = useState(false);
  const [showRestored, setShowRestored] = useState(false);

  useEffect(() => {
    if (!isOnline) {
      setWasOffline(true);
      setShowRestored(false);
    } else if (wasOffline) {
      setShowRestored(true);
      const timer = window.setTimeout(() => {
        setShowRestored(false);
        setWasOffline(false);
      }, 3000);
      return () => window.clearTimeout(timer);
    }
  }, [isOnline, wasOffline]);

  if (isOnline && !showRestored) return null;

  if (showRestored) {
    return (
      <div className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-4 right-4 sm:right-auto z-50 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-600/95 px-3.5 py-2.5 text-xs font-medium text-white shadow-lg backdrop-blur-md">
        <Wifi className="h-4 w-4 shrink-0" />
        <span>Internet aloqasi tiklandi</span>
      </div>
    );
  }

  return (
    <div className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-4 right-4 sm:right-auto z-50 flex items-center gap-2 rounded-xl border border-amber-500/45 bg-amber-600/95 px-3.5 py-2.5 text-xs font-medium text-white shadow-lg backdrop-blur-md">
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>Oflayn rejim — keshlangan sahifa ko‘rsatilmoqda</span>
    </div>
  );
};
