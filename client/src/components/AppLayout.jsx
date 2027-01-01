import { useState, useRef, useEffect } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { clearAuthSession, getAuthUser } from '../services/authService.js';

const PORTAL_MENUS = [
  {
    label: 'Học vụ & Đào tạo',
    items: [
      { label: 'Trang chủ cổng thông tin', to: '/' },
      { label: 'Chương trình đào tạo (HK 1–8)', to: '/program' },
      { label: 'Tiến độ 4 khối kiến thức', to: '/progress' },
      { label: 'Thời khóa biểu (Sắp ra mắt)', to: '/' },
    ],
  },
  {
    label: 'Tiện ích Sinh viên',
    items: [
      { label: 'Hồ sơ cá nhân', to: '/profile' },
      { label: 'Ví xu UC & Sổ cái', to: '/wallet' },
      { label: 'Check-in GPS & Uy tín', to: '/reputation' },
      { label: 'Thông báo & Sự kiện (Sắp ra mắt)', to: '/' },
    ],
  },
];

export default function AppLayout() {
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(() => getAuthUser());
  const navRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const syncAuth = () => setCurrentUser(getAuthUser());
    window.addEventListener('universe:auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('universe:auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const handleLogout = () => {
    clearAuthSession();
    setMobileOpen(false);
    navigate('/login');
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setOpenDropdown(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-blue-900/20 bg-blue-900 text-white shadow-sm">
        <div
          ref={navRef}
          className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6"
        >
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-400 font-bold text-blue-950 shadow-inner">
              QNU
            </div>
            <div className="leading-tight">
              <div className="text-base font-bold tracking-tight">
                UniVerse QNU
              </div>
              <div className="text-[11px] text-blue-200">
                Cổng Hỗ trợ Sinh viên ĐH Quy Nhơn
              </div>
            </div>
          </Link>

          {/* Desktop Navigation with Dropdowns */}
          <nav className="hidden items-center gap-2 md:flex">
            <Link
              to="/"
              className="rounded-md px-3 py-2 text-sm font-medium text-blue-100 transition hover:bg-blue-800 hover:text-white"
            >
              Trang chủ
            </Link>
            {currentUser ? (
              <div className="flex items-center gap-2 pl-2">
                <span className="rounded-md bg-blue-800 px-3 py-1.5 text-xs font-medium text-blue-100">
                  {currentUser.fullName} ({currentUser.ucBalance} UC)
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-md border border-blue-700 px-3 py-1.5 text-sm font-medium text-blue-100 transition hover:bg-blue-800 hover:text-white"
                >
                  Đăng xuất
                </button>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-md px-3 py-2 text-sm font-medium text-blue-100 transition hover:bg-blue-800 hover:text-white"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="rounded-md bg-amber-400 px-3 py-2 text-sm font-semibold text-blue-950 transition hover:bg-amber-300"
                >
                  Đăng ký
                </Link>
              </>
            )}
            {PORTAL_MENUS.map((menu) => {
              const isOpen = openDropdown === menu.label;
              return (
                <div key={menu.label} className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenDropdown(isOpen ? null : menu.label)
                    }
                    className="flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-blue-100 transition hover:bg-blue-800 hover:text-white"
                  >
                    <span>{menu.label}</span>
                    <span className="text-xs">{isOpen ? '▲' : '▼'}</span>
                  </button>
                  {isOpen && (
                    <div className="absolute right-0 mt-2 w-60 rounded-lg border border-slate-200 bg-white py-1.5 text-slate-800 shadow-xl">
                      {menu.items.map((item) => (
                        <Link
                          key={item.label}
                          to={item.to}
                          onClick={() => setOpenDropdown(null)}
                          className="block px-4 py-2 text-sm transition hover:bg-blue-50 hover:text-blue-900"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-md border border-blue-700 px-3 py-1.5 text-sm font-medium text-blue-100 hover:bg-blue-800 md:hidden"
            aria-label="Mở menu điều hướng"
          >
            {mobileOpen ? 'Đóng' : 'Menu'}
          </button>
        </div>

        {/* Mobile Navigation */}
        {mobileOpen && (
          <div className="border-t border-blue-800 bg-blue-950 px-4 py-3 md:hidden">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="block rounded-md px-3 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Trang chủ
            </Link>
            {currentUser ? (
              <button
                type="button"
                onClick={handleLogout}
                className="mt-1 block w-full rounded-md border border-blue-700 px-3 py-2 text-left text-sm font-medium text-blue-100 hover:bg-blue-800"
              >
                Đăng xuất ({currentUser.fullName})
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="mt-1 block rounded-md px-3 py-2 text-sm font-medium text-blue-100 hover:bg-blue-800"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="mt-1 block rounded-md bg-amber-400 px-3 py-2 text-sm font-semibold text-blue-950 hover:bg-amber-300"
                >
                  Đăng ký tài khoản
                </Link>
              </>
            )}
            {PORTAL_MENUS.map((menu) => (
              <div key={menu.label} className="mt-2">
                <div className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-blue-300">
                  {menu.label}
                </div>
                {menu.items.map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-md px-3 py-2 text-sm text-blue-100 hover:bg-blue-800"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        UniVerse QNU — Hệ thống Hỗ trợ Sinh viên Trường Đại học Quy Nhơn
      </footer>
    </div>
  );
}
