import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchStudentProgram } from '../services/programService.js';
import { getAuthUser } from '../services/authService.js';
import { useToast } from '../components/ToastContext.jsx';

export default function StudentProgress() {
  const { showToast } = useToast();
  const [authUser] = useState(() => getAuthUser());
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadProgress = useCallback(async () => {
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
    loadProgress();
  }, [loadProgress]);

  if (!authUser) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-lg font-bold text-slate-900">
          Tiến độ học tập theo 4 khối kiến thức
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Vui lòng đăng nhập để theo dõi tiến độ tích lũy tín chỉ.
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
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">
                Tiến độ học tập theo 4 khối kiến thức
              </h1>
              {program?.isSampleData && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  {program.sampleLabel || 'Dữ liệu mẫu QNU'}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Tổng tín chỉ tích lũy:{' '}
              <span className="font-bold text-blue-900">
                {program?.summary?.completedCredits ?? 0} /{' '}
                {program?.summary?.totalCredits ?? 0} TC (
                {program?.summary?.percent ?? 0}%)
              </span>
            </p>
          </div>
          <Link
            to="/program"
            className="rounded-lg border border-blue-900 px-4 py-2 text-sm font-medium text-blue-900 hover:bg-blue-50"
          >
            Xem khung CTĐT HK 1–8
          </Link>
        </div>
      </section>

      {loading ? (
        <p className="text-sm text-slate-500">Đang tải tiến độ...</p>
      ) : (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(program?.blocks || []).map((block) => (
            <div
              key={block.knowledgeBlock}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  {block.knowledgeBlock}
                </h2>
                <span className="text-sm font-bold text-blue-900">
                  {block.percent}%
                </span>
              </div>

              <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-blue-800 transition-all"
                  style={{ width: `${block.percent}%` }}
                />
              </div>

              <div className="mt-3 flex justify-between text-xs text-slate-600">
                <span>
                  Hoàn thành: <strong>{block.completedCredits}</strong> /{' '}
                  {block.totalCredits} TC
                </span>
                <span>
                  Học phần: {block.completedCourses} / {block.totalCourses} môn
                </span>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
