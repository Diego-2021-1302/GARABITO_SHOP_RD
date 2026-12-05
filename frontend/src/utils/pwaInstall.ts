export interface DeferredInstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PWAInstallSnapshot {
  prompt: DeferredInstallPrompt | null;
  installed: boolean;
}

const listeners = new Set<() => void>();
let snapshot: PWAInstallSnapshot = { prompt: null, installed: false };

const notifyListeners = () => {
  listeners.forEach((listener) => listener());
};

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    snapshot = { ...snapshot, prompt: event as DeferredInstallPrompt };
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    snapshot = { prompt: null, installed: true };
    notifyListeners();
  });
}

export const subscribeToPWAInstall = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const getPWAInstallSnapshot = () => snapshot;

export const promptPWAInstall = async () => {
  const deferredPrompt = snapshot.prompt;
  if (!deferredPrompt) return 'unavailable' as const;

  await deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  snapshot = {
    prompt: null,
    installed: outcome === 'accepted' || snapshot.installed,
  };
  notifyListeners();
  return outcome;
};
