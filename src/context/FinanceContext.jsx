import { createContext, useState, useEffect, useContext } from 'react';
import { AuthContext } from './AuthContext';
import { apiFetch } from '../utils/api';
import { localMonthKey } from '../utils/dates';

export const FinanceContext = createContext();

export const FinanceProvider = ({ children }) => {
  const [transactions, setTransactions] = useState([]);
  const [wallet, setWallet] = useState({ bca_balance: 0, cash_balance: 0 });
  const [accounts, setAccounts] = useState([]);
  // 'failed' means nothing could be loaded yet, so zeros must not be shown as balances.
  const [loadState, setLoadState] = useState('loading');
  const { user } = useContext(AuthContext);

  const [showBalance, setShowBalanceState] = useState(() => {
    try {
      const saved = localStorage.getItem('duitflow_showBalance');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const setShowBalance = (val) => {
    setShowBalanceState(val);
    try {
      localStorage.setItem('duitflow_showBalance', JSON.stringify(val));
    } catch {}
  };

  const normalizeAccountType = (value) => {
    const normalized = String(value || '').trim().toLowerCase();
    if (normalized === 'cash') return 'cash';
    if (normalized === 'bca') return 'bca';
    return '';
  };

  useEffect(() => {
    const loadFinanceData = async () => {
      if (!user) {
        setTransactions([]);
        setWallet({ bca_balance: 0, cash_balance: 0 });
        setAccounts([]);
        setLoadState('loading');
        return;
      }
      try {
        const [txResponse, walletResponse] = await Promise.all([
          apiFetch('/transactions'),
          apiFetch('/wallets')
        ]);

        if (txResponse.ok) {
          const data = await txResponse.json();
          const resFormatted = data.map((tx) => {
            const legacyType = normalizeAccountType(tx.account_type) || 'bca';

            return {
              ...tx,
              amount: parseFloat(tx.amount),
              account_type: tx.account_type || legacyType,
              account_name: tx.account_name || (legacyType === 'cash' ? 'Cash' : 'Bank BCA')
            };
          });
          setTransactions(resFormatted);
        }

        if (walletResponse.ok) {
          const walletData = await walletResponse.json();
          setWallet({
            bca_balance: parseFloat(walletData.bca_balance || 0),
            cash_balance: parseFloat(walletData.cash_balance || 0)
          });
          setAccounts(Array.isArray(walletData.accounts)
            ? walletData.accounts.map((account) => ({ ...account, balance: parseFloat(account.balance || 0) }))
            : []);
        }
        if (!txResponse.ok || !walletResponse.ok) throw new Error('Server error');
        setLoadState('ready');
      } catch (err) {
        console.error('Failed to load finance data from DB:', err);
        setLoadState((state) => (state === 'ready' ? state : 'failed'));
      }
    };
    loadFinanceData();

    const handleRefreshFinance = () => {
      loadFinanceData();
    };
    const events = ['finance:refresh', 'data:reload', 'online'];
    events.forEach((name) => window.addEventListener(name, handleRefreshFinance));
    return () => {
      events.forEach((name) => window.removeEventListener(name, handleRefreshFinance));
    };
  }, [user]);

  const addTransaction = async (newTx) => {
    if (!user) return { ok: false, error: 'User not found' };
    try {
      const response = await apiFetch('/transactions', {
        method: 'POST',
        body: newTx
      });

      if (response.ok) {
        const savedTx = await response.json();
        savedTx.amount = parseFloat(savedTx.amount);
        savedTx.account_type = savedTx.account_type || newTx.account_type || 'bank';
        savedTx.account_name = savedTx.account_name || newTx.account_name || 'Akun';
        setTransactions((prev) => prev.some((tx) => String(tx.id) === String(savedTx.id))
          ? prev
          : [savedTx, ...prev]);

        const walletResponse = await apiFetch('/wallets');
        if (walletResponse.ok) {
          const walletData = await walletResponse.json();
          setWallet({
            bca_balance: parseFloat(walletData.bca_balance || 0),
            cash_balance: parseFloat(walletData.cash_balance || 0)
          });
          setAccounts(Array.isArray(walletData.accounts)
            ? walletData.accounts.map((account) => ({ ...account, balance: parseFloat(account.balance || 0) }))
            : []);
        }

        return { ok: true };
      }

      const errorData = await response.json().catch(() => ({}));
      return { ok: false, error: errorData.error || 'Failed to save transaction' };
    } catch (err) {
      console.error('Failed to save transaction to DB:', err);
      return { ok: false, error: 'Network error' };
    }
  };

  const addAccount = async ({ name, account_type, initial_balance }) => {
    if (!user) return { ok: false, error: 'User not found' };
    try {
      const response = await apiFetch('/accounts', {
        method: 'POST',
        body: { name, account_type, initial_balance }
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return { ok: false, error: data.error || 'Gagal menambah akun' };
      setAccounts((previous) => [...previous, { ...data, balance: parseFloat(data.balance || 0) }]);
      return { ok: true, account: data };
    } catch (err) {
      console.error('Failed to create account:', err);
      return { ok: false, error: 'Network error' };
    }
  };

  const updateWallet = async ({ bca_balance, cash_balance }) => {
    if (!user) return { ok: false, error: 'User not found' };
    try {
      const response = await apiFetch('/wallets', {
        method: 'PUT',
        body: { bca_balance, cash_balance }
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        return { ok: false, error: errData.error || 'Failed to update wallet' };
      }
      const data = await response.json();
      setWallet({
        bca_balance: parseFloat(data.bca_balance || 0),
        cash_balance: parseFloat(data.cash_balance || 0)
      });
      if (Array.isArray(data.accounts)) {
        setAccounts(data.accounts.map((account) => ({ ...account, balance: parseFloat(account.balance || 0) })));
      }
      return { ok: true };
    } catch (err) {
      console.error('Failed to update wallet in DB:', err);
      return { ok: false, error: 'Network error' };
    }
  };

  const resetFinance = async (password) => {
    if (!user) return { ok: false, error: 'Masuk dulu untuk mereset data.' };
    try {
      const response = await apiFetch('/reset', {
        method: 'POST',
        body: { password }
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        return { ok: false, error: data.error || 'Data gagal direset. Coba lagi.' };
      }
      setTransactions([]);
      setWallet({ bca_balance: 0, cash_balance: 0 });
      setAccounts((previous) => previous.map((account) => ({ ...account, balance: 0 })));
      return { ok: true };
    } catch (err) {
      console.error('Failed to reset finance data:', err);
      return { ok: false, error: 'Tidak dapat terhubung ke server. Periksa koneksimu.' };
    }
  };

  const walletBalance = accounts.length
    ? accounts.reduce((sum, account) => sum + parseFloat(account.balance || 0), 0)
    : parseFloat(wallet.bca_balance || 0) + parseFloat(wallet.cash_balance || 0);
  const txDerivedBalance = transactions.reduce(
    (acc, curr) => (curr.negative ? acc - curr.amount : acc + curr.amount),
    0
  );
  // Fallback to transaction-derived balance when wallet API is unavailable/empty.
  const currentBalance = walletBalance !== 0 || transactions.length === 0 ? walletBalance : txDerivedBalance;
  const currentMonth = localMonthKey(new Date());
  const currentMonthTransactions = transactions.filter((tx) => localMonthKey(tx.time) === currentMonth);
  const monthlyIncome = currentMonthTransactions
    .filter((tx) => !tx.negative)
    .reduce((acc, curr) => acc + curr.amount, 0);
  const monthlySpend = currentMonthTransactions
    .filter((tx) => tx.negative)
    .reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <FinanceContext.Provider
      value={{
        transactions,
        setTransactions,
        loadState,
        addTransaction,
        currentBalance,
        monthlyIncome,
        monthlySpend,
        wallet,
        accounts,
        addAccount,
        updateWallet,
        resetFinance,
        showBalance,
        setShowBalance
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};
