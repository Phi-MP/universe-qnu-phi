import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchMyProfile,
  updateMyProfile,
} from '../services/profileService.js';
import { getAuthUser, saveAuthSession } from '../services/authService.js';
import { useToast } from '../components/ToastContext.jsx';

const PRIVACY_OPTIONS = [
  { key: 'showEmail', label: 'Hiển thị Email với người khác' },
  { key: 'showHometown', label: 'Hiển thị Quê quán với người khác' },
  { key: 'showDateOfBirth', label: 'Hiển thị Ngày sinh với người khác' },
  { key: 'showGender', label: 'Hiển thị Giới tính với người khác' },
];

export default function StudentUpdateProfile() {
  const { showToast } = useToast();
  const [authUser, setAuthUser] = useState(() => getAuthUser());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    major: '',
    hometown: '',
    dateOfBirth: '',
    gender: '',
  });
  const [privacy, setPrivacy] = useState({
    showEmail: true,
    showHometown: true,
    showDateOfBirth: false,
    showGender: true,
  });

  const [avatarUrl, setAvatarUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);

  // Canvas cropper state
  const [cropTarget, setCropTarget] = useState(null); // 'avatar' | 'coverImage' | null
  const [cropSrc, setCropSrc] = useState('');
  const [cropZoom, setCropZoom] = useState(1);
  const [cropOffsetX, setCropOffsetX] = useState(0);
  const [cropOffsetY, setCropOffsetY] = useState(0);
  const cropImgRef = useRef(null);
  const canvasRef = useRef(null);

  const loadProfile = useCallback(async () => {
    if (!getAuthUser()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetchMyProfile();
      const user = res.data.user;
      setAuthUser(user);
      setForm({
        fullName: user.fullName || '',
        email: user.email || '',
        major: user.major || '',
        hometown: user.hometown || '',
        dateOfBirth: user.dateOfBirth || '',
        gender: user.gender || '',
      });
      if (user.privacySettings) {
        setPrivacy(user.privacySettings);
      }
      setAvatarUrl(user.avatarUrl || '');
      setCoverUrl(user.coverUrl || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const drawCropPreview = useCallback(() => {
    const canvas = canvasRef.current;
    const img = cropImgRef.current;
    if (!canvas || !img || !img.complete) return;

    const ctx = canvas.getContext('2d');
    const isAvatar = cropTarget === 'avatar';
    canvas.width = isAvatar ? 320 : 640;
    canvas.height = isAvatar ? 320 : 200;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const baseScale = Math.max(
      canvas.width / img.naturalWidth,
      canvas.height / img.naturalHeight
    );
    const scale = baseScale * cropZoom;
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const dx = (canvas.width - drawW) / 2 + cropOffsetX;
    const dy = (canvas.height - drawH) / 2 + cropOffsetY;

    ctx.drawImage(img, dx, dy, drawW, drawH);
  }, [cropTarget, cropZoom, cropOffsetX, cropOffsetY]);

  useEffect(() => {
    if (cropTarget && cropSrc) {
      drawCropPreview();
    }
  }, [cropTarget, cropSrc, drawCropPreview]);

  const handleSelectImage = (target, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCropTarget(target);
      setCropSrc(String(reader.result));
      setCropZoom(1);
      setCropOffsetX(0);
      setCropOffsetY(0);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleConfirmCrop = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const previewUrl = URL.createObjectURL(blob);
        const file = new File([blob], `${cropTarget}-${Date.now()}.png`, {
          type: 'image/png',
        });
        if (cropTarget === 'avatar') {
          setAvatarFile(file);
          setAvatarUrl(previewUrl);
        } else {
          setCoverFile(file);
          setCoverUrl(previewUrl);
        }
        setCropTarget(null);
        setCropSrc('');
      },
      'image/png',
      0.92
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('fullName', form.fullName);
      fd.append('email', form.email);
      fd.append('major', form.major);
      fd.append('hometown', form.hometown);
      fd.append('dateOfBirth', form.dateOfBirth);
      fd.append('gender', form.gender);
      fd.append('privacySettings', JSON.stringify(privacy));
      if (avatarFile) fd.append('avatar', avatarFile);
      if (coverFile) fd.append('coverImage', coverFile);

      const res = await updateMyProfile(fd);
      const updatedUser = res.data.user;
      setAuthUser(updatedUser);
      setAvatarUrl(updatedUser.avatarUrl || '');
      setCoverUrl(updatedUser.coverUrl || '');
      setAvatarFile(null);
      setCoverFile(null);

      const token = localStorage.getItem('universe_token');
      if (token) {
        saveAuthSession({ token, user: updatedUser });
      }
      showToast(res.message || 'Cập nhật hồ sơ thành công!', 'success');
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!authUser) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-lg font-bold text-slate-900">Hồ sơ cá nhân</h1>
        <p className="mt-2 text-sm text-slate-600">
          Vui lòng đăng nhập để xem và cập nhật hồ sơ sinh viên.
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
      {/* Cover & Avatar Header Card */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="relative h-44 bg-gradient-to-r from-blue-900 to-sky-700 sm:h-52">
          {coverUrl && (
            <img
              src={coverUrl}
              alt="Ảnh bìa"
              className="h-full w-full object-cover"
            />
          )}
          <label className="absolute right-4 bottom-4 cursor-pointer rounded-lg bg-slate-900/75 px-3 py-1.5 text-xs font-medium text-white backdrop-blur hover:bg-slate-900">
            Đổi ảnh bìa
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleSelectImage('coverImage', e)}
            />
          </label>
        </div>

        <div className="relative flex flex-col gap-4 px-6 pb-6 sm:flex-row sm:items-end">
          <div className="relative -mt-14 h-28 w-28 shrink-0 overflow-hidden rounded-full border-4 border-white bg-slate-200 shadow-md">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Ảnh đại diện"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-blue-100 text-2xl font-bold text-blue-900">
                {(form.fullName || authUser.username || 'Q')[0].toUpperCase()}
              </div>
            )}
            <label className="absolute inset-x-0 bottom-0 cursor-pointer bg-slate-900/70 py-1 text-center text-[11px] font-medium text-white hover:bg-slate-900">
              Đổi ảnh
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleSelectImage('avatar', e)}
              />
            </label>
          </div>

          <div className="flex-1 pt-2">
            <h1 className="text-xl font-bold text-slate-900">
              {form.fullName || authUser.fullName}
            </h1>
            <p className="text-sm text-slate-600">
              @{authUser.username} • {form.major || authUser.major}
            </p>
          </div>
        </div>
      </section>

      {/* Crop Modal */}
      {cropTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-xl rounded-xl bg-white p-6 shadow-2xl">
            <h2 className="text-base font-bold text-slate-900">
              {cropTarget === 'avatar'
                ? 'Cắt ảnh đại diện (1:1)'
                : 'Cắt ảnh bìa (16:5)'}
            </h2>
            <img
              ref={cropImgRef}
              src={cropSrc}
              alt="Crop source"
              onLoad={drawCropPreview}
              className="hidden"
            />
            <div className="mt-4 flex justify-center overflow-hidden rounded-lg bg-slate-900 p-2">
              <canvas
                ref={canvasRef}
                className="max-h-64 max-w-full rounded border border-slate-700"
              />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="text-xs text-slate-600">
                Thu phóng ({cropZoom.toFixed(1)}x)
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.1"
                  value={cropZoom}
                  onChange={(e) => setCropZoom(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
              <label className="text-xs text-slate-600">
                Dịch ngang ({cropOffsetX}px)
                <input
                  type="range"
                  min="-200"
                  max="200"
                  step="5"
                  value={cropOffsetX}
                  onChange={(e) => setCropOffsetX(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
              <label className="text-xs text-slate-600">
                Dịch dọc ({cropOffsetY}px)
                <input
                  type="range"
                  min="-200"
                  max="200"
                  step="5"
                  value={cropOffsetY}
                  onChange={(e) => setCropOffsetY(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setCropTarget(null);
                  setCropSrc('');
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmCrop}
                className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Áp dụng ảnh đã cắt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Update Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-base font-semibold text-slate-900">
          Thông tin cá nhân & Quyền riêng tư
        </h2>

        {loading && (
          <p className="mt-3 text-sm text-slate-500">Đang tải hồ sơ...</p>
        )}

        {error && (
          <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="fullName"
              className="block text-sm font-medium text-slate-700"
            >
              Họ và tên
            </label>
            <input
              id="fullName"
              type="text"
              required
              value={form.fullName}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, fullName: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-slate-700"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={form.email}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, email: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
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
              type="text"
              required
              value={form.major}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, major: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="hometown"
              className="block text-sm font-medium text-slate-700"
            >
              Quê quán
            </label>
            <input
              id="hometown"
              type="text"
              value={form.hometown}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, hometown: e.target.value }))
              }
              placeholder="vd: Bình Định"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="dateOfBirth"
              className="block text-sm font-medium text-slate-700"
            >
              Ngày sinh
            </label>
            <input
              id="dateOfBirth"
              type="date"
              value={form.dateOfBirth}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, dateOfBirth: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="gender"
              className="block text-sm font-medium text-slate-700"
            >
              Giới tính
            </label>
            <select
              id="gender"
              value={form.gender}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, gender: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            >
              <option value="">-- Chọn giới tính --</option>
              <option value="Nam">Nam</option>
              <option value="Nữ">Nữ</option>
              <option value="Khác">Khác</option>
            </select>
          </div>
        </div>

        <div className="mt-6 border-t border-slate-200 pt-5">
          <h3 className="text-sm font-semibold text-slate-800">
            Cấu hình ẩn/hiện thông tin riêng tư
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {PRIVACY_OPTIONS.map((opt) => (
              <label
                key={opt.key}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={Boolean(privacy[opt.key])}
                  onChange={(e) =>
                    setPrivacy((prev) => ({
                      ...prev,
                      [opt.key]: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Đang lưu thay đổi...' : 'Lưu hồ sơ'}
          </button>
        </div>
      </form>
    </div>
  );
}
