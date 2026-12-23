import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __campusDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    window.__campusDeferredInstallPrompt = event as BeforeInstallPromptEvent;
    window.dispatchEvent(new Event('campus-pwa-install-available'));
  });

  window.addEventListener('appinstalled', () => {
    window.__campusDeferredInstallPrompt = null;
    window.dispatchEvent(new Event('campus-pwa-installed'));
  });

  if ('serviceWorker' in navigator) {
    registerSW({
      immediate: true,
      onRegisteredSW(_swUrl, registration) {
        if (registration) {
          window.dispatchEvent(new Event('campus-pwa-sw-ready'));
        }
      },
      onRegisterError(error) {
        console.warn('PWA service worker registration failed:', error);
      },
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
