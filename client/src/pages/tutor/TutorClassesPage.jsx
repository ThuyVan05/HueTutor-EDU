import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  ArrowRight,
  CheckCircle2,
  Clock,
  Wallet,
  ShieldAlert,
  Lock,
  CalendarCheck2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient';
import StatusBadge from '../../components/StatusBadge';
import { formatCurrencyVND, formatDateVN } from '../../constants/hueData';

export default function TutorClassesPage() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verificationStatus, setVerificationStatus] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [classesRes, profileRes] = await Promise.all([
          axiosClient.get('/classes'),
          axiosClient.get('/tutors/me/profile').catch(() => ({ data: { data: null } })),
        ]);
        setClasses(classesRes.data.data || []);
        setVerificationStatus(profileRes.data.data?.verification_status || 'UNVERIFIED');
      } catch (err) {
        toast.error(err.response?.data?.message || 'Không thể tải danh sách lớp dạy.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const isVerified = verificationStatus === 'VERIFIED';

  const handleConfirmTrial = async (classId) => {
    if (!isVerified) {
      toast.error(
        'Hồ sơ của bạn chưa hoàn tất xác thực 3 lớp (cần được Quản trị viên duyệt thẻ sinh viên) nên chưa thể xác nhận lịch học thử.'
      );
      return;
    }

    setConfirmingId(classId);
    try {
      const res = await axiosClient.patch(`/classes/${classId}/confirm-trial`);
      toast.success(res.data.message);
      const updated = res.data?.data;
      setClasses((prev) =>
        prev.map((c) =>
          c.id === classId
            ? {
                ...c,
                status: updated?.status || 'TRIAL',
                trial_confirmed: updated?.trial_confirmed ?? true,
              }
            : c
        )
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xác nhận lịch dạy thử.');
    } finally {
      setConfirmingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Lớp học đang giảng dạy &amp; Lịch học thử
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Xác nhận lịch dạy thử, cập nhật tiến độ từng chuyên đề trong lộ trình học tập và tạo
            phiếu điểm danh sau mỗi buổi dạy.
          </p>
        </div>
        <Link to="/tutor/requests" className="btn-primary">
          Tìm thêm lớp mới tại Huế
        </Link>
      </div>

      {/* Warning banner when tutor is not yet verified */}
      {!loading && !isVerified && (
        <div className="mt-5 flex flex-col justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-5 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-amber-950">
                Hồ sơ chưa hoàn tất xác thực 3 lớp — Khóa xác nhận lịch dạy thử
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-amber-900">
                Bạn cần bổ sung ảnh thẻ sinh viên và được Quản trị viên phê duyệt (xác thực toàn
                diện 3 lớp) để mở khóa thao tác xác nhận lịch dạy thử và nhận lớp mới.
              </p>
            </div>
          </div>
          <Link
            to="/tutor/profile"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700"
          >
            <span>Hoàn tất xác thực thẻ SV</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card h-64 animate-pulse p-6" />
          ))}
        </div>
      ) : classes.length === 0 ? (
        <div className="mt-6 card p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-base font-bold text-slate-900">Bạn chưa có lớp dạy nào</p>
          <Link to="/tutor/requests" className="btn-primary mt-5">
            Xem danh sách yêu cầu tìm gia sư
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
          {classes.map((cls) => {
            const isTrialWaitingConfirm = cls.status === 'TRIAL' && !cls.trial_confirmed;
            const isTrialConfirmed = cls.status === 'TRIAL' && Boolean(cls.trial_confirmed);
            return (
              <article key={cls.id} className="card-hover flex h-full flex-col justify-between p-6">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-extrabold text-slate-900">
                        {cls.subject} — {cls.grade_level}
                      </h3>
                      <p className="mt-1 truncate text-xs font-semibold text-slate-600">
                        Học sinh: {cls.student?.user?.full_name} (P. {cls.student?.ward || 'Huế'})
                      </p>
                    </div>
                    <StatusBadge
                      status={isTrialWaitingConfirm ? 'TRIAL_UNCONFIRMED' : cls.status}
                    />
                  </div>

                  <div className="mt-5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                      <span>Tiến độ lộ trình</span>
                      <span className="text-indigo-600">
                        {cls.summary_stats?.progress_percent || 0}%
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all"
                        style={{ width: `${cls.summary_stats?.progress_percent || 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                    <div>
                      <span className="text-[11px] text-slate-400">Đã duyệt</span>
                      <p className="mt-0.5 flex items-center gap-1 font-bold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span>{cls.summary_stats?.confirmed_sessions || 0}</span>
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400">Chờ duyệt</span>
                      <p className="mt-0.5 flex items-center gap-1 font-bold text-amber-600">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        <span>{cls.summary_stats?.pending_sessions || 0}</span>
                      </p>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] text-slate-400">Tạm tính</span>
                      <p className="mt-0.5 flex items-center gap-1 truncate font-bold text-slate-900">
                        <Wallet className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                        <span className="truncate">
                          {formatCurrencyVND(cls.summary_stats?.estimated_tuition || 0)}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Stage 1 & Stage 2 Class Lifecycle Controls */}
                  {isTrialWaitingConfirm && (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                      <button
                        type="button"
                        disabled={!isVerified || confirmingId === cls.id}
                        onClick={() => handleConfirmTrial(cls.id)}
                        className={
                          !isVerified
                            ? 'inline-flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-400'
                            : 'btn-success w-full py-2 text-xs'
                        }
                      >
                        {!isVerified ? (
                          <>
                            <Lock className="h-3.5 w-3.5 shrink-0" />
                            <span>Xác nhận lịch dạy thử (Đã khóa)</span>
                          </>
                        ) : (
                          <>
                            <CalendarCheck2 className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              {confirmingId === cls.id
                                ? 'Đang xác nhận...'
                                : 'Xác nhận lịch dạy thử'}
                            </span>
                          </>
                        )}
                      </button>

                      {!isVerified && (
                        <p className="mt-2 text-[11px] leading-relaxed text-amber-800">
                          Cần hoàn tất xác thực thẻ sinh viên 3 lớp để xác nhận lịch dạy thử.{' '}
                          <Link
                            to="/tutor/profile"
                            className="font-bold text-indigo-600 underline hover:text-indigo-800"
                          >
                            Cập nhật ngay
                          </Link>
                        </p>
                      )}
                    </div>
                  )}

                  {isTrialConfirmed && (
                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-[11px] font-semibold text-amber-800">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>
                        Đã xác nhận lịch dạy thử • Chờ Học sinh chốt mở lớp chính thức sau buổi thử
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-400">
                    Học thử: {formatDateVN(cls.trial_date)}
                  </span>
                  <Link to={`/classes/${cls.id}`} className="btn-primary py-2 text-xs">
                    <span>Quản lý lớp</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
