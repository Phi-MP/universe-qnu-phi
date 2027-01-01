import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  checkInGPS,
  fetchReputation,
  rateUser,
} from '../services/reputationService.js';
import { getAuthUser } from '../services/authService.js';
import { useToast } from '../components/ToastContext.jsx';

export default function CheckinReputationPage() {
  const { showToast } = useToast();
  const [authUser] = useState(() => getAuthUser());
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  // GPS state
  const [coords, setCoords] = useState({ latitude: '', longitude: '' });
  const [checkingIn, setCheckingIn] = useState(false);

  // Rating state
  const [targetUsername, setTargetUsername] = useState('');
  const [score, setScore] = useState(5);
  const [comment, setComment] = useState('');
  const [ratingLoading, setRatingLoading] = useState(false);

  const loadSummary = useCallback(async () => {
    const user = getAuthUser();
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetchReputation(user.id);
      setSummary(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleGetBrowserGps = () => {
    if (!navigator.geolocation) {
      showToast('Trình duyệt không hỗ trợ định vị GPS.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          latitude: String(pos.coords.latitude),
          longitude: String(pos.coords.longitude),
        });
        showToast('Đã lấy tọa độ GPS hiện tại!', 'info');
      },
      () => {
        showToast(
          'Không thể lấy vị trí GPS. Vui lòng cấp quyền hoặc nhập tay.',
          'warning'
        );
      }
    );
  };

  const handleCheckin = async (e) => {
    e.preventDefault();
    setCheckingIn(true);
    try {
      const res = await checkInGPS({
        latitude: Number(coords.latitude),
        longitude: Number(coords.longitude),
      });
      showToast(res.message || 'Check-in thành công!', 'success');
      await loadSummary();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleRate = async (e) => {
    e.preventDefault();
    setRatingLoading(true);
    try {
      const res = await rateUser({
        targetUsername,
        score: Number(score),
        comment,
      });
      showToast(res.message || 'Đánh giá thành công!', 'success');
      setTargetUsername('');
      setComment('');
      setScore(5);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRatingLoading(false);
    }
  };

  if (!authUser) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-lg font-bold text-slate-900">
          Check-in GPS & Đánh giá uy tín
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Vui lòng đăng nhập để check-in tại trường và đánh giá thành viên.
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
      {/* Overview */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-xs text-slate-500">Điểm uy tín</div>
          <div className="mt-1 text-2xl font-bold text-amber-500">
            {summary?.user ? `${summary.user.reputationScore} / 5.0 ★` : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {summary?.user?.ratingCount ?? 0} lượt đánh giá
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-xs text-slate-500">Số lần Check-in tại QNU</div>
          <div className="mt-1 text-2xl font-bold text-blue-900">
            {summary?.user?.checkinCount ?? 0} lần
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {summary?.user?.lastCheckinAt
              ? `Gần nhất: ${new Date(summary.user.lastCheckinAt).toLocaleString('vi-VN')}`
              : 'Chưa có lượt check-in'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-xs text-slate-500">Tài khoản</div>
          <div className="mt-1 text-lg font-bold text-slate-900">
            {authUser.fullName}
          </div>
          <div className="mt-1 text-xs text-slate-500">@{authUser.username}</div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* GPS Check-in */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Check-in vị trí GPS tại trường
            </h2>
            <button
              type="button"
              onClick={handleGetBrowserGps}
              className="rounded-md bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100"
            >
              Lấy GPS tự động
            </button>
          </div>

          <form onSubmit={handleCheckin} className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="latitude"
                  className="block text-xs font-medium text-slate-700"
                >
                  Vĩ độ (Latitude)
                </label>
                <input
                  id="latitude"
                  type="number"
                  step="any"
                  required
                  value={coords.latitude}
                  onChange={(e) =>
                    setCoords((prev) => ({ ...prev, latitude: e.target.value }))
                  }
                  placeholder="vd: 13.7591"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="longitude"
                  className="block text-xs font-medium text-slate-700"
                >
                  Kinh độ (Longitude)
                </label>
                <input
                  id="longitude"
                  type="number"
                  step="any"
                  required
                  value={coords.longitude}
                  onChange={(e) =>
                    setCoords((prev) => ({ ...prev, longitude: e.target.value }))
                  }
                  placeholder="vd: 109.2189"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={checkingIn}
              className="w-full rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {checkingIn ? 'Đang xác thực vị trí...' : 'Xác nhận Check-in'}
            </button>
          </form>
        </section>

        {/* Rate Member */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">
            Đánh giá uy tín thành viên
          </h2>

          <form onSubmit={handleRate} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="targetUsername"
                  className="block text-xs font-medium text-slate-700"
                >
                  Tên đăng nhập thành viên
                </label>
                <input
                  id="targetUsername"
                  type="text"
                  required
                  value={targetUsername}
                  onChange={(e) => setTargetUsername(e.target.value)}
                  placeholder="vd: 4551050002"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="score"
                  className="block text-xs font-medium text-slate-700"
                >
                  Số sao (1–5)
                </label>
                <select
                  id="score"
                  value={score}
                  onChange={(e) => setScore(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                >
                  {[5, 4, 3, 2, 1].map((s) => (
                    <option key={s} value={s}>
                      {s} sao
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="comment"
                className="block text-xs font-medium text-slate-700"
              >
                Nhận xét
              </label>
              <input
                id="comment"
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Nhận xét về độ uy tín (tùy chọn)"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={ratingLoading}
              className="w-full rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
            >
              {ratingLoading ? 'Đang gửi...' : 'Gửi đánh giá uy tín'}
            </button>
          </form>
        </section>
      </div>

      {/* Recent Ratings Received */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Nhận xét uy tín gần đây
        </h2>
        {loading ? (
          <p className="mt-3 text-sm text-slate-500">Đang tải...</p>
        ) : !summary?.recentRatings?.length ? (
          <p className="mt-3 text-sm text-slate-500">
            Chưa có nhận xét nào dành cho bạn.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {summary.recentRatings.map((r) => (
              <li key={r.id} className="py-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-900">
                    {r.rater.fullName} (@{r.rater.username})
                  </span>
                  <span className="font-semibold text-amber-500">
                    {r.score} ★
                  </span>
                </div>
                {r.comment && (
                  <p className="mt-1 text-xs text-slate-600">{r.comment}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
