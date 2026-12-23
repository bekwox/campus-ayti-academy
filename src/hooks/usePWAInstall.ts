import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __campusDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export type InstallUnsupportedReason =
  | 'iframe'
  | 'in_app_browser'
  | 'ios_safari'
  | 'ios_other_browser'
  | 'insecure_context'
  | 'unsupported_browser'
  | 'android_manual'
  | 'desktop_manual';

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? window.__campusDeferredInstallPrompt || null : null,
  );
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isSafari, setIsSafari] = useState(false);
  const [isFirefox, setIsFirefox] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [isIframe, setIsIframe] = useState(false);
  const [isSecure, setIsSecure] = useState(true);
  const [swReady, setSwReady] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<'accepted' | 'dismissed' | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const standaloneMq = window.matchMedia('(display-mode: standalone)');
    const fullscreenMq = window.matchMedia('(display-mode: fullscreen)');
    const minimalMq = window.matchMedia('(display-mode: minimal-ui)');

    const checkStandalone = () => {
      const standalone =
        standaloneMq.matches ||
        fullscreenMq.matches ||
        minimalMq.matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true;
      setIsInstalled(standalone);
    };
    checkStandalone();

    const ua = window.navigator.userAgent.toLowerCase();
    const iosDevice =
      /iphone|ipad|ipod/.test(ua) ||
      (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
    const androidDevice = /android/.test(ua);
    const safariBrowser = iosDevice && /safari/.test(ua) && !/crios|fxios|edgios|opios/.test(ua);
    const firefoxBrowser = /firefox|fxios/.test(ua);
    const embeddedBrowser = /telegram|instagram|fbav|fban|micromessenger|wv\)/.test(ua);

    let insideIframe = false;
    try {
      insideIframe = window.self !== window.top;
    } catch {
      insideIframe = true;
    }

    setIsIOS(iosDevice);
    setIsAndroid(androidDevice);
    setIsSafari(safariBrowser);
    setIsFirefox(firefoxBrowser);
    setIsInAppBrowser(embeddedBrowser);
    setIsIframe(insideIframe);
    setIsSecure(window.isSecureContext !== false);

    if (window.__campusDeferredInstallPrompt) {
      setDeferredPrompt(window.__campusDeferredInstallPrompt);
    }

    const checkSW = () => {
      if (!('serviceWorker' in navigator)) {
        setSwReady(false);
        return;
      }
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => {
          setSwReady(!!(reg && (reg.active || reg.installing || reg.waiting)));
        })
        .catch(() => setSwReady(false));
    };

    checkSW();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then(() => setSwReady(true))
        .catch(() => {});
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__campusDeferredInstallPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const handleEarlyPromptSignal = () => {
      if (window.__campusDeferredInstallPrompt) {
        setDeferredPrompt(window.__campusDeferredInstallPrompt);
      }
    };

    const handleAppInstalled = () => {
      window.__campusDeferredInstallPrompt = null;
      setDeferredPrompt(null);
      setIsInstalled(true);
      setLastOutcome('accepted');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('campus-pwa-install-available', handleEarlyPromptSignal);
    window.addEventListener('campus-pwa-installed', handleAppInstalled);
    window.addEventListener('campus-pwa-sw-ready', checkSW);
    window.addEventListener('appinstalled', handleAppInstalled);
    navigator.serviceWorker?.addEventListener?.('controllerchange', checkSW);
    standaloneMq.addEventListener?.('change', checkStandalone);
    fullscreenMq.addEventListener?.('change', checkStandalone);
    minimalMq.addEventListener?.('change', checkStandalone);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('campus-pwa-install-available', handleEarlyPromptSignal);
      window.removeEventListener('campus-pwa-installed', handleAppInstalled);
      window.removeEventListener('campus-pwa-sw-ready', checkSW);
      window.removeEventListener('appinstalled', handleAppInstalled);
      navigator.serviceWorker?.removeEventListener?.('controllerchange', checkSW);
      standaloneMq.removeEventListener?.('change', checkStandalone);
      fullscreenMq.removeEventListener?.('change', checkStandalone);
      minimalMq.removeEventListener?.('change', checkStandalone);
    };
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent =
      deferredPrompt ||
      (typeof window !== 'undefined' ? window.__campusDeferredInstallPrompt : null);

    if (!promptEvent) return 'unavailable';

    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      // BeforeInstallPromptEvent can only be prompted once per Chromium spec
      window.__campusDeferredInstallPrompt = null;
      setDeferredPrompt(null);
      setLastOutcome(outcome);

      if (outcome === 'accepted') {
        setIsInstalled(true);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      window.__campusDeferredInstallPrompt = null;
      setDeferredPrompt(null);
      return 'unavailable';
    }
  }, [deferredPrompt]);

  const unsupportedReason: InstallUnsupportedReason = isIframe
    ? 'iframe'
    : isInAppBrowser
      ? 'in_app_browser'
      : isIOS
        ? isSafari
          ? 'ios_safari'
          : 'ios_other_browser'
        : !isSecure
          ? 'insecure_context'
          : isFirefox
            ? 'unsupported_browser'
            : isAndroid
              ? 'android_manual'
              : 'desktop_manual';

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    isAndroid,
    isSafari,
    isFirefox,
    isInAppBrowser,
    isIframe,
    isSecure,
    swReady,
    lastOutcome,
    unsupportedReason,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}
