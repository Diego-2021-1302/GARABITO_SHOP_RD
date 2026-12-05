import { useState, useSyncExternalStore } from 'react';
import { Download, X } from 'lucide-react';
import {
  getPWAInstallSnapshot,
  promptPWAInstall,
  subscribeToPWAInstall,
} from '../../utils/pwaInstall';

const PWAInstallPrompt = () => {
  const { prompt, installed } = useSyncExternalStore(
    subscribeToPWAInstall,
    getPWAInstallSnapshot,
    getPWAInstallSnapshot,
  );
  const [dismissed, setDismissed] = useState(false);
  const [error, setError] = useState('');
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;

  if (installed || isStandalone || dismissed || (!prompt && !isIOS)) return null;

  const handleInstall = async () => {
    setError('');
    try {
      const outcome = await promptPWAInstall();
      if (outcome === 'unavailable') {
        setError('La instalación no está disponible en este momento.');
        return;
      }
      setDismissed(true);
    } catch {
      setError('No se pudo iniciar la instalación. Inténtalo desde el menú del navegador.');
    }
  };

  return (
    <aside
      aria-live="polite"
      className="fixed bottom-24 left-4 right-4 z-[100] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-white/15 bg-slate-950/90 p-3 text-white shadow-2xl shadow-black/30 backdrop-blur-xl sm:bottom-6 sm:left-auto sm:right-6"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-primary">
        <Download size={19} aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">Garabito Shop</p>
        <p className="text-xs text-slate-300">
          {prompt
            ? 'Instala la tienda en tu dispositivo.'
            : 'Compartir → Añadir a pantalla de inicio'}
        </p>
        {error && <p className="mt-1 text-xs text-rose-300">{error}</p>}
      </div>
      {prompt && (
        <button
          type="button"
          onClick={handleInstall}
          className="shrink-0 rounded-xl bg-brand-primary px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-primary/85"
        >
          Instalar
        </button>
      )}
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Cerrar aviso de instalación"
        className="shrink-0 rounded-lg p-2 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </aside>
  );
};

export default PWAInstallPrompt;
