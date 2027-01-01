import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchCoinHistory,
  fetchWalletBalance,
  topUpUC,
  transferUC,
  withdrawUC,
} from '../services/walletService.js';
import { getAuthUser, saveAuthSession } from '../services/authService.js';
import { useToast } from '../components/ToastContext.jsx';

export default function WalletPage() {
  const { showToast } = useToast();
  const [user, setUser] = useState(() => getAuthUser());
  const [entries, setEntries] = useState([]);
  const [chainInfo, setChainInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [mode, setMode] = useState('topup');
  const [amount, setAmount] = useState('');
  const [toUsername, setToUsername] = useState('');
  const [description, setDescription] = useState('');

  const loadWalletData = useCallback(async () => {
    const authUser = getAuthUser();
    if (!authUser) return;
    setLoading(true);
    setError('');
    try {
      const [balRes, histRes] = await Promise.all([
        fetchWalletBalance(),
        fetchCoinHistory(authUser.id),
      ]);
      const updatedUser = balRes.data.user;
      setUser(updatedUser);
      const token = localStorage.getItem('universe_token');
      if (token) {
        saveAuthSession({ token, user: updatedUser });
      }
      setEntries(histRes.data.entries || []);
      setChainInfo(histRes.data.chainIntegrity || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWalletData();
  }, [loadWalletData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const numAmount = Number(amount);
      let res;
      if (mode === 'topup') {
        res = await topUpUC({ amount: numAmount, description });
      } else if (mode === 'withdraw') {
        res = await withdrawUC({ amount: numAmount, description });
      } else {
        res = await transferUC({
          toUsername,
          amount: numAmount,
          description,
        });
      }
      showToast(res.message || 'Giao dịch thành công!', 'success');
      setAmount('');
      setToUsername('');
      setDescription('');
      await loadWalletData();
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-lg font-bold text-slate-900">
          Ví xu UC & Sổ cái Crypto Ledger
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Vui lòng đăng nhập để xem số dư và thực hiện giao dịch xu UC.
        </p>
        <Link
          to="/login"
          className="mt-4 inline-block rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          Đến trang đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Balance & Chain Status */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-blue-900/20 bg-blue-900 p-6 text-white shadow-sm md:col-span-2">
          <div className="text-xs uppercase tracking-wider text-blue-200">
            Số dư khả dụng ({user.username})
          </div>
          <div className="mt-2 text-3xl font-bold text-amber-300">
            {user.ucBalance.toLocaleString('vi-VN')} UC
          </div>
          <div className="mt-1 text-xs text-blue-200">
            Chủ ví: {user.fullName} — Ngành: {user.major}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Toàn vẹn Sổ cái SHA-256
          </div>
          {chainInfo ? (
            <div className="mt-2">
              <div
                className={`text-sm font-bold ${
                  chainInfo.valid ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {chainInfo.valid
                  ? '✓ Chuỗi Hash hợp lệ'
                  : `✕ Đứt gãy tại block #${chainInfo.brokenAtId}`}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Tổng số block toàn hệ thống: {chainInfo.totalBlocks}
              </div>
            </div>
          ) : (
            <div className="mt-2 text-sm text-slate-500">Đang kiểm tra...</div>
          )}
        </div>
      </section>

      {/* Transaction Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">
          {[
            { id: 'topup', label: 'Nạp xu (Giả lập)' },
            { id: 'withdraw', label: 'Rút xu (Giả lập)' },
            { id: 'transfer', label: 'Chuyển xu' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                mode === tab.id
                  ? 'bg-blue-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {mode === 'transfer' && (
            <div>
              <label
                htmlFor="toUsername"
                className="block text-sm font-medium text-slate-700"
              >
                Tên đăng nhập người nhận
              </label>
              <input
                id="toUsername"
                type="text"
                required
                value={toUsername}
                onChange={(e) => setToUsername(e.target.value)}
                placeholder="vd: 4551050002"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="amount"
              className="block text-sm font-medium text-slate-700"
            >
              Số xu UC
            </label>
            <input
              id="amount"
              type="number"
              min="1"
              step="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="vd: 100"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-slate-700"
            >
              Ghi chú
            </label>
            <input
              id="description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nội dung giao dịch (tùy chọn)"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Đang xử lý...' : 'Xác nhận giao dịch'}
            </button>
          </div>
        </form>
      </section>

      {/* Ledger History */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Lịch sử biến động & Block Sổ cái
          </h2>
          <button
            type="button"
            onClick={loadWalletData}
            disabled={loading}
            className="text-xs font-medium text-blue-800 hover:underline"
          >
            {loading ? 'Đang tải...' : 'Làm mới'}
          </button>
        </div>

        {entries.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            Chưa có giao dịch nào được ghi nhận.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">Block</th>
                  <th className="py-2 pr-3">Loại</th>
                  <th className="py-2 pr-3">Biến động</th>
                  <th className="py-2 pr-3">Số dư sau</th>
                  <th className="py-2 pr-3">Mô tả</th>
                  <th className="py-2">Hash (SHA-256)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3 font-mono text-xs text-slate-600">
                      #{entry.id}
                    </td>
                    <td className="py-2.5 pr-3 text-xs font-medium text-slate-700">
                      {entry.type}
                    </td>
                    <td
                      className={`py-2.5 pr-3 font-semibold ${
                        entry.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {entry.amount >= 0 ? `+${entry.amount}` : entry.amount} UC
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-slate-800">
                      {entry.balanceAfter} UC
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-slate-600">
                      {entry.description}
                    </td>
                    <td
                      className="py-2.5 font-mono text-[11px] text-slate-500"
                      title={`Prev: ${entry.previousHash}\nHash: ${entry.hash}`}
                    >
                      {entry.hash.slice(0, 14)}…
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
