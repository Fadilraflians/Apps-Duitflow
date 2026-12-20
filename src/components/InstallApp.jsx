import { useState } from 'react';
import { isIOS, useInstall } from '../utils/install';
import { Icon, Modal } from './ui';

const DISMISS_KEY = 'duitflow_install_dismissed';

const IOS_STEPS = [
  ['ios_share', 'Buka situs ini di Safari, lalu ketuk tombol Bagikan.'],
  ['add_box', 'Pilih "Tambah ke Layar Utama".'],
  ['check_circle', 'Ketuk "Tambah", lalu buka DuitFlow dari layar utama.'],
];
const OTHER_STEPS = [
  ['more_vert', 'Buka situs ini di Chrome, lalu ketuk menu titik tiga.'],
  ['install_mobile', 'Pilih "Instal aplikasi" atau "Tambahkan ke layar utama".'],
  ['check_circle', 'Ketuk "Instal", lalu buka DuitFlow dari layar utama.'],
];

/**
 * Renders `children(install)`, where `install` opens the browser's install
 * dialog, or shows the manual steps when the browser has none (iPhone).
 * Renders nothing once DuitFlow runs as an installed app.
 */
export function InstallApp({ children }) {
  const { isInstalled, promptInstall } = useInstall();
  const [helpOpen, setHelpOpen] = useState(false);
  if (isInstalled) return null;

  const install = async () => { if (!(await promptInstall())) setHelpOpen(true); };
  return (
    <>
      {children(install)}
      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title="Pasang DuitFlow" subtitle="Tiga langkah, tanpa toko aplikasi." icon="install_mobile">
        <ol className="space-y-4">
          {(isIOS() ? IOS_STEPS : OTHER_STEPS).map(([icon, text], i) => (
            <li key={icon} className="flex items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-gold"><Icon name={icon} /></span>
              <span className="text-[14px] text-ink"><span className="font-semibold">{i + 1}.</span> {text}</span>
            </li>
          ))}
        </ol>
        <button type="button" onClick={() => setHelpOpen(false)} className="btn-primary mt-6 w-full">Mengerti</button>
      </Modal>
    </>
  );
}

/** Dismissible invitation on the home screen, for phones only. */
export function InstallBanner() {
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(DISMISS_KEY) === '1'; } catch { return false; }
  });
  if (dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    try { localStorage.setItem(DISMISS_KEY, '1'); } catch { /* Storage may be disabled. */ }
  };
  return (
    <InstallApp>
      {(install) => (
        <div className="card mb-5 flex items-center gap-3 p-3.5 lg:hidden">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-gold"><Icon name="install_mobile" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-ink">Pasang di HP</p>
            <p className="text-[12px] text-ink-3">Buka dari layar utama.</p>
          </div>
          <button type="button" onClick={install} className="btn-gold px-4 py-2 text-[13px]">Pasang</button>
          <button type="button" onClick={dismiss} className="icon-btn -mr-1 h-9 w-9" aria-label="Tutup ajakan pasang"><Icon name="close" className="text-[18px]" /></button>
        </div>
      )}
    </InstallApp>
  );
}
