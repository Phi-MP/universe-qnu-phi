import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import {
  loginAccount,
  loginWithGoogle,
  saveAuthSession,
} from '../services/authService.js';
import { useToast } from '../components/ToastContext.jsx';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

export default function LoginPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [form, setForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await loginAccount(form);
      saveAuthSession(res.data);
      showToast(res.message || 'Đăng nhập thành công!', 'success');
      navigate('/');
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    if (!credentialResponse?.credential) {
      showToast('Không nhận được mã xác thực từ Google.', 'error');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await loginWithGoogle(credentialResponse.credential);
      saveAuthSession(res.data);
      showToast(res.message || 'Đăng nhập Google thành công!', 'success');
      navigate('/');
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Đăng nhập UniVerse QNU
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Sử dụng tài khoản sinh viên hoặc đăng nhập nhanh qua Google.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="username"
              className="block text-sm font-medium text-slate-700"
            >
              Tên đăng nhập
            </label>
            <input
              id="username"
              name="username"
              type="text"
              required
              value={form.username}
              onChange={handleChange}
              placeholder="Nhập tên đăng nhập"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-slate-700"
            >
              Mật khẩu
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              value={form.password}
              onChange={handleChange}
              placeholder="Nhập mật khẩu"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-xs uppercase text-slate-400">Hoặc</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        {GOOGLE_CLIENT_ID ? (
          <div className="flex justify-center">
            <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() =>
                  showToast('Đăng nhập Google thất bại.', 'error')
                }
              />
            </GoogleOAuthProvider>
          </div>
        ) : (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs text-amber-800">
            Chưa cấu hình <code>VITE_GOOGLE_CLIENT_ID</code> để hiển thị nút
            Google OAuth2.
          </div>
        )}

        <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
          <Link
            to="/forgot-password"
            className="font-medium text-blue-800 hover:underline"
          >
            Quên mật khẩu?
          </Link>
          <div>
            Chưa có tài khoản?{' '}
            <Link
              to="/register"
              className="font-medium text-blue-800 hover:underline"
            >
              Đăng ký ngay
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
