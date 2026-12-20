import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import AppShell from '../components/AppShell';
import { PasswordField } from '../components/AuthLayout';
import { InstallApp } from '../components/InstallApp';
import { Alert, Card, Icon, Modal, QuickAmounts } from '../components/ui';
import AmountInput, { parseAmount } from '../components/AmountInput';
import { AuthContext } from '../context/AuthContext';
import { FinanceContext } from '../context/FinanceContext';
import { useTheme } from '../context/ThemeContext';
import { formatIDR, initialsOf } from '../utils/format';

function Toggle({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-gold' : 'bg-line'}`}>
      <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${checked ? 'translate-x-5' : ''}`} />
    </button>
  );
}

function Row({ icon, title, hint, right, to, onClick }) {
  const inner = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-ink-2"><Icon name={icon} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold text-ink">{title}</span>
        {hint && <span className="block truncate text-[12px] text-ink-3">{hint}</span>}
      </span>
      {right ?? <Icon name="chevron_right" className="text-ink-3" />}
    </>
  );
  const cls = 'flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition hover:bg-surface-2/60';
  if (to) return <Link to={to} className={cls}>{inner}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={cls}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}

export default function Profile() {
  const { user, logout, updateUserLimit } = useContext(AuthContext);
  const { accounts, transactions, resetFinance, showBalance, setShowBalance } = useContext(FinanceContext);
  const { theme, toggleTheme } = useTheme();
  const [limitOpen, setLimitOpen] = useState(false);
  const [limitAmt, setLimitAmt] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const [resetPassword, setResetPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const displayName = user?.full_name?.trim() || user?.fullName?.trim() || user?.name?.trim() || user?.email?.split('@')?.[0] || 'Tamu';
  const monthlyLimit = Number(user?.monthly_limit) || 0;

  const saveLimit = (e) => {
    e.preventDefault();
    if (parseAmount(limitAmt) > 0) { updateUserLimit(parseAmount(limitAmt)); setLimitOpen(false); setLimitAmt(''); }
  };

  const openReset = () => { setResetPassword(''); setResetError(''); setResetDone(false); setResetOpen(true); };
  const closeReset = () => { if (!resetting) { setResetOpen(false); setResetPassword(''); } };
  const handleReset = async (e) => {
    e.preventDefault();
    if (resetting) return;
    setResetError('');
    setResetting(true);
    const result = await resetFinance(resetPassword);
    setResetting(false);
    if (!result.ok) { setResetError(result.error); return; }
    setResetPassword('');
    setResetOpen(false);
    setResetDone(true);
  };

  return (
    <AppShell alwaysShow title="Profil" subtitle="Atur akun dan preferensi aplikasi.">
      <div className="mx-auto max-w-2xl space-y-5">
        <section className="lux-card flex items-center gap-4 p-6 animate-fade-up">
          <span className="relative z-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#D6B97B]/15 text-xl font-semibold text-[#D6B97B] ring-1 ring-[#D6B97B]/30">
            {initialsOf(user)}
          </span>
          <div className="relative z-10 min-w-0">
            <p className="truncate font-display text-[28px] leading-tight">{displayName}</p>
            <p className="truncate text-[13px] text-[#F2EFE8]/60">{user?.email || 'Belum masuk'}</p>
          </div>
        </section>

        {!user && (
          <Card className="card-pad flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[14px] text-ink-2">Masuk untuk menyimpan data keuanganmu dengan aman.</p>
            <Link to="/login" className="btn-primary">Masuk</Link>
          </Card>
        )}

        <div>
          <p className="eyebrow mb-2 px-1">Keuangan</p>
          <Card className="divide-y divide-line/70 overflow-hidden">
            <Row icon="account_balance_wallet" title="Akun & saldo" hint={`${accounts.length} akun terhubung`} to="/money-details" />
            <Row icon="tune" title="Batas pengeluaran bulanan" hint={monthlyLimit ? formatIDR(monthlyLimit) : 'Belum diatur'} onClick={() => setLimitOpen(true)} />
            <Row icon="calendar_month" title="Ringkasan bulanan" hint="Laporan pemasukan & pengeluaran" to="/monthly-summary" />
          </Card>
        </div>

        <InstallApp>
          {(install) => (
            <div>
              <p className="eyebrow mb-2 px-1">Aplikasi</p>
              <Card className="overflow-hidden">
                <Row icon="install_mobile" title="Pasang DuitFlow" hint="Buka langsung dari layar utama" onClick={install} />
              </Card>
            </div>
          )}
        </InstallApp>

        <div>
          <p className="eyebrow mb-2 px-1">Tampilan</p>
          <Card className="divide-y divide-line/70 overflow-hidden">
            <Row icon={theme === 'dark' ? 'dark_mode' : 'light_mode'} title="Mode gelap" hint={theme === 'dark' ? 'Aktif' : 'Nonaktif'}
              right={<Toggle checked={theme === 'dark'} onChange={toggleTheme} label="Mode gelap" />} />
            <Row icon={showBalance ? 'visibility' : 'visibility_off'} title="Tampilkan saldo" hint="Sembunyikan nominal saat di tempat umum"
              right={<Toggle checked={showBalance} onChange={() => setShowBalance(!showBalance)} label="Tampilkan saldo" />} />
          </Card>
        </div>

        {user && (
          <div>
            <p className="eyebrow mb-2 px-1">Data</p>
            <Card className="overflow-hidden">
              <Row icon="restart_alt" title="Reset data keuangan" hint="Mulai lagi dari Rp 0" onClick={openReset} />
            </Card>
            {resetDone && (
              <p role="status" className="mt-3 flex items-center gap-2 px-1 text-[13px] font-medium text-pos">
                <Icon name="check_circle" className="text-[18px]" />Data sudah direset. Semua saldo sekarang Rp 0.
              </p>
            )}
          </div>
        )}

        {user && (
          <button type="button" onClick={logout} className="btn w-full border border-line bg-surface py-3.5 text-neg hover:bg-neg/10">
            <Icon name="logout" />Keluar
          </button>
        )}
        <p className="pb-4 text-center text-[12px] text-ink-3">DuitFlow · Kelola uang dengan tenang</p>
      </div>

      <Modal open={limitOpen} onClose={() => setLimitOpen(false)} title="Batas bulanan" subtitle="Kami akan mengingatkan saat mendekati batas." icon="tune">
        <form onSubmit={saveLimit} className="space-y-6">
          <div className="rounded-3xl bg-surface-2/60 px-4 py-6 text-center">
            <p className="eyebrow">Batas pengeluaran (Rp)</p>
            <AmountInput autoFocus required value={limitAmt} onChange={setLimitAmt}
              placeholder={monthlyLimit ? new Intl.NumberFormat('id-ID').format(monthlyLimit) : '5.000.000'}
              className="num mt-2 w-full border-0 bg-transparent p-0 text-center text-4xl font-semibold text-ink outline-none placeholder:text-ink-3/50" />
          </div>
          <QuickAmounts amounts={[1000000, 3000000, 5000000, 10000000]} onPick={setLimitAmt} />
          <button type="submit" className="btn-primary w-full py-3.5">Simpan batas</button>
        </form>
      </Modal>

      <Modal open={resetOpen} onClose={closeReset} title="Reset data keuangan?" subtitle="Tidak bisa dibatalkan." icon="restart_alt">
        <form onSubmit={handleReset} className="space-y-5">
          <ul className="space-y-2.5 text-[14px] text-ink-2">
            <li className="flex gap-2.5"><Icon name="delete" className="mt-0.5 text-[18px] text-neg" />{transactions.length} transaksi masuk dan keluar dihapus permanen.</li>
            <li className="flex gap-2.5"><Icon name="exposure_zero" className="mt-0.5 text-[18px] text-neg" />Saldo semua akun menjadi Rp 0.</li>
            <li className="flex gap-2.5"><Icon name="check" className="mt-0.5 text-[18px] text-pos" />Daftar akun, tujuan tabungan, dan batas bulanan tetap ada.</li>
          </ul>
          {resetError && <Alert>{resetError}</Alert>}
          <label className="block">
            <span className="label">Kata sandi untuk konfirmasi</span>
            <PasswordField value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} placeholder="Kata sandi akunmu" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={closeReset} disabled={resetting} className="btn-ghost">Batal</button>
            <button type="submit" disabled={resetting || !resetPassword} className="btn bg-neg text-white hover:brightness-110">{resetting ? 'Mereset…' : 'Reset data'}</button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
