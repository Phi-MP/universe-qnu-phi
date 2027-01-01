import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchStudentProgram,
  seedStudentSampleData,
} from '../services/programService.js';
import { getAuthUser } from '../services/authService.js';
import { useToast } from '../components/ToastContext.jsx';

const CATEGORY_BADGE = {
  'Bắt buộc': 'bg-blue-100 text-blue-800',
  'Tự chọn': 'bg-amber-100 text-amber-800',
  'Đại cương': 'bg-slate-100 text-slate-700',
};

const STATUS_LABEL = {
  COMPLETED: { text: 'Đã hoàn thành', cls: 'text-emerald-600' },
  IN_PROGRESS: { text: 'Đang học', cls: 'text-sky-600' },
  NOT_STARTED: { text: 'Chưa học', cls: 'text-slate-400' },
};

export default function StudentProgram() {
  const { showToast } = useToast();
  const [authUser] = useState(() => getAuthUser());
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [semesterFilter, setSemesterFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const loadProgram = useCallback(async () => {
    const user = getAuthUser();
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetchStudentProgram(user.id);
      setProgram(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadProgram();
  }, [loadProgram]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await seedStudentSampleData();
      showToast(res.message || 'Đã nạp dữ liệu mẫu QNU!', 'success');
      await loadProgram();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSeeding(false);
    }
  };

  if (!authUser) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-lg font-bold text-slate-900">
          Chương trình đào tạo (HK 1–8)
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Vui lòng đăng nhập để xem khung chương trình đào tạo theo ngành.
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

  const filteredCourses = (program?.courses || []).filter((c) => {
    const matchSem =
      semesterFilter === 'ALL' || c.semester === Number(semesterFilter);
    const matchCat =
      categoryFilter === 'ALL' || c.category === categoryFilter;
    return matchSem && matchCat;
  });

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">
                Khung Chương trình đào tạo (HK 1–8)
              </h1>
              {program?.isSampleData && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  {program.sampleLabel || 'Dữ liệu mẫu QNU'}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Ngành: <span className="font-medium">{authUser.major}</span> — Sinh
              viên: {authUser.fullName}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/progress"
              className="rounded-lg border border-blue-900 px-4 py-2 text-sm font-medium text-blue-900 hover:bg-blue-50"
            >
              Xem tiến độ 4 khối
            </Link>
            <button
              type="button"
              onClick={handleSeed}
              disabled={seeding}
              className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {seeding ? 'Đang nạp...' : 'Nạp dữ liệu mẫu QNU'}
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-100 pt-4">
          <select
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-700 focus:outline-none"
          >
            <option value="ALL">Tất cả học kỳ (HK 1–8)</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((hk) => (
              <option key={hk} value={hk}>
                Học kỳ {hk}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-700 focus:outline-none"
          >
            <option value="ALL">Tất cả phân loại</option>
            <option value="Bắt buộc">Bắt buộc</option>
            <option value="Tự chọn">Tự chọn</option>
            <option value="Đại cương">Đại cương</option>
          </select>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        {loading ? (
          <p className="text-sm text-slate-500">Đang tải chương trình đào tạo...</p>
        ) : filteredCourses.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-500">
            Chưa có học phần nào. Hãy bấm{' '}
            <span className="font-semibold text-blue-900">
              Nạp dữ liệu mẫu QNU
            </span>{' '}
            để khởi tạo khung CTĐT mẫu HK 1–8.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">HK</th>
                  <th className="py-2 pr-3">Mã HP</th>
                  <th className="py-2 pr-3">Tên học phần</th>
                  <th className="py-2 pr-3">TC</th>
                  <th className="py-2 pr-3">Phân loại</th>
                  <th className="py-2 pr-3">Khối kiến thức</th>
                  <th className="py-2">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCourses.map((c) => {
                  const st = STATUS_LABEL[c.status] || STATUS_LABEL.NOT_STARTED;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-semibold text-blue-900">
                        HK {c.semester}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-xs text-slate-600">
                        {c.code}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">
                        {c.name}
                      </td>
                      <td className="py-2.5 pr-3">{c.credits}</td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            CATEGORY_BADGE[c.category] || 'bg-slate-100'
                          }`}
                        >
                          {c.category}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-slate-600">
                        {c.knowledgeBlock}
                      </td>
                      <td className={`py-2.5 text-xs font-semibold ${st.cls}`}>
                        {st.text}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
