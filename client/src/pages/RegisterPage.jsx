import { useState } from 'react';
import { Link } from 'react-router-dom';
import { registerAccount } from '../services/authService.js';
import { useToast } from '../components/ToastContext.jsx';

const PASSWORD_RULES = [
  { label: 'Ít nhất 8 ký tự', test: (pw) => pw.length >= 8 },
  { label: 'Có chữ hoa (A-Z)', test: (pw) => /[A-Z]/.test(pw) },
  { label: 'Có chữ thường (a-z)', test: (pw) => /[a-z]/.test(pw) },
  { label: 'Có chữ số (0-9)', test: (pw) => /[0-9]/.test(pw) },
  { label: 'Có ký tự đặc biệt (!@#$...)', test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

export default function RegisterPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    username: '',
    email: '',
    fullName: '',
    major: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdUser, setCreatedUser] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await registerAccount(form);
      setCreatedUser(res.data.user);
      showToast(res.message || 'Đăng ký thành công!', 'success');
      setForm({
        username: '',
        email: '',
        fullName: '',
        major: '',
        password: '',
      });
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Đăng ký tài khoản Sinh viên
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Tạo tài khoản UniVerse QNU để nhận ngay{' '}
          <span className="font-semibold text-amber-600">250 xu UC</span> khởi
          tạo.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {createdUser && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <div className="font-semibold">
              Tạo tài khoản thành công cho {createdUser.fullName}!
            </div>
            <div className="mt-1">
              Tên đăng nhập: <span className="font-medium">{createdUser.username}</span> — Số dư hiện tại:{' '}
              <span className="font-bold">{createdUser.ucBalance} UC</span>
            </div>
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
              placeholder="vd: 4551050001"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div>
            <label
              htmlFor="fullName"
              className="block text-sm font-medium text-slate-700"
            >
              Họ và tên
            </label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              required
              value={form.fullName}
              onChange={handleChange}
              placeholder="vd: Nguyễn Văn An"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700"
              >
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="sinhvien@qnu.edu.vn"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>
            <div>
              <label
                htmlFor="major"
                className="block text-sm font-medium text-slate-700"
              >
                Ngành học
              </label>
              <input
                id="major"
                name="major"
                type="text"
                required
                value={form.major}
                onChange={handleChange}
                placeholder="vd: Công nghệ thông tin"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>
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
              placeholder="Nhập mật khẩu mạnh"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
            <ul className="mt-2 grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
              {PASSWORD_RULES.map((rule) => {
                const passed = rule.test(form.password);
                return (
                  <li
                    key={rule.label}
                    className={passed ? 'text-emerald-600' : 'text-slate-500'}
                  >
                    {passed ? '✓' : '○'} {rule.label}
                  </li>
                );
              })}
            </ul>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Đang tạo tài khoản...' : 'Đăng ký tài khoản'}
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-slate-500">
          <Link to="/" className="text-blue-800 hover:underline">
            ← Quay lại trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}
