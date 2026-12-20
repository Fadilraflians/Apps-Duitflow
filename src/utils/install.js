import { useSyncExternalStore } from 'react';

// Chrome fires beforeinstallprompt once, often before React renders, so it is
// captured here as soon as the app starts.
let promptEvent = null;
let installed = typeof window !== 'undefined'
  && (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  promptEvent = event;
  notify();
});
window.addEventListener('appinstalled', () => {
  promptEvent = null;
  installed = true;
  notify();
});

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** iPadOS reports itself as a Mac, so touch support is checked as well. */
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const useInstall = () => {
  const isInstalled = useSyncExternalStore(subscribe, () => installed);
  const canPrompt = useSyncExternalStore(subscribe, () => Boolean(promptEvent));
  /** Opens the browser's install dialog. Returns false if it is unavailable. */
  const promptInstall = async () => {
    if (!promptEvent) return false;
    const event = promptEvent;
    promptEvent = null; // Each event can be used only once.
    try {
      await event.prompt();
      await event.userChoice;
      return true;
    } catch {
      return false;
    } finally {
      notify();
    }
  };
  return { isInstalled, canPrompt, promptInstall };
};

const subscribeOnline = (listener) => {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
};
export const useOnline = () => useSyncExternalStore(subscribeOnline, () => navigator.onLine);

export const registerServiceWorker = () => {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => console.error('Service worker failed:', err));
  });
};
