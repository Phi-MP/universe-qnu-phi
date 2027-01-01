import { useCallback, useEffect, useState } from 'react';
import { fetchHealth } from '../services/healthService.js';
import { useToast } from '../components/ToastContext.jsx';

export default function HomePage() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { showToast } = useToast();

  const loadHealth = useCallback(async (notify = false) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchHealth();
      setHealth(res.data);
      if (notify) {
        showToast('Kiểm tra trạng thái hệ thống thành công!', 'success');
      }
    } catch (err) {
      setError(err.message);
      if (notify) {
        showToast(err.message, 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadHealth(false);
  }, [loadHealth]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Chào mừng đến với UniVerse QNU
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Nền tảng khởi tạo chuẩn hóa cho hệ thống hỗ trợ sinh viên Trường
              Đại học Quy Nhơn.
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadHealth(true)}
            disabled={loading}
            className="inline-flex items-center justify-center rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Đang kiểm tra...' : 'Kiểm tra kết nối'}
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Trạng thái máy chủ (GET /api/health)
        </h2>

        {loading && (
          <p className="mt-3 text-sm text-slate-500">
            Đang tải trạng thái hệ thống...
          </p>
        )}

        {!loading && error && (
          <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            Không thể kết nối API: {error}
          </div>
        )}

        {!loading && !error && health && (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
              <div className="text-xs text-slate-500">Trạng thái</div>
              <div className="mt-1 text-sm font-semibold text-emerald-600">
                {health.status === 'ok' ? 'Hoạt động bình thường' : health.status}
              </div>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
              <div className="text-xs text-slate-500">Cơ sở dữ liệu</div>
              <div className="mt-1 text-sm font-semibold text-slate-800">
                {health.database === 'connected' ? 'Đã kết nối (SQLite)' : health.database}
              </div>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
              <div className="text-xs text-slate-500">Dịch vụ</div>
              <div className="mt-1 text-sm font-semibold text-slate-800">
                {health.service}
              </div>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
              <div className="text-xs text-slate-500">Thời gian hoạt động</div>
              <div className="mt-1 text-sm font-semibold text-slate-800">
                {health.uptime} giây
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
