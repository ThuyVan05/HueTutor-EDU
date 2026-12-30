import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  MapPin,
  Wallet,
  Calendar,
  BookOpen,
  CheckCircle2,
  Filter,
  ShieldAlert,
  Lock,
  ArrowRight,
  Inbox,
  RotateCcw,
  CalendarClock,
  Clock,
  Send,
  X,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient';
import {
  SUBJECTS,
  GRADE_LEVELS,
  HUE_WARDS,
  formatCurrencyVND,
  getDayLabel,
  getShiftLabel,
} from '../../constants/hueData';

export default function TutorRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verificationStatus, setVerificationStatus] = useState(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [applyingId, setApplyingId] = useState(null);
  const [applyModal, setApplyModal] = useState({
    open: false,
    request: null,
    proposed_rate: '',
    message: '',
  });
  const [filters, setFilters] = useState({ subject: '', grade_level: '', ward: '' });

  useEffect(() => {
    const fetchProfileStatus = async () => {
      try {
        const res = await axiosClient.get('/tutors/me/profile');
        setVerificationStatus(res.data.data?.verification_status || 'UNVERIFIED');
      } catch {
        setVerificationStatus('UNVERIFIED');
      } finally {
        setProfileLoaded(true);
      }
    };
    fetchProfileStatus();
  }, []);

  const isVerified = verificationStatus === 'VERIFIED';

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = { status: 'OPEN' };
      if (filters.subject) params.subject = filters.subject;
      if (filters.grade_level) params.grade_level = filters.grade_level;
      if (filters.ward) params.ward = filters.ward;

      const res = await axiosClient.get('/requests', { params });
      setRequests(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tải danh sách yêu cầu.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const openApplyModal = (reqItem) => {
    if (!profileLoaded) return;
    if (!isVerified) {
      toast.error(
        'Hồ sơ của bạn chưa hoàn tất xác thực 3 lớp (cần được Quản trị viên duyệt thẻ sinh viên) nên chưa thể ứng tuyển nhận lớp.'
      );
      return;
    }
    setApplyModal({
      open: true,
      request: reqItem,
      proposed_rate: String(reqItem.offered_rate || 150000),
      message: '',
    });
  };

  const handleSubmitApplication = async (e) => {
    e.preventDefault();
    const reqItem = applyModal.request;
    if (!reqItem?.id) return;

    const numericProposedRate = Math.round(Number(applyModal.proposed_rate));
    if (!Number.isFinite(numericProposedRate) || numericProposedRate < 50000 || numericProposedRate > 5000000) {
      toast.error('Vui lòng nhập mức học phí đề xuất hợp lệ (từ 50.000đ đến 5.000.000đ/buổi).');
      return;
    }

    setApplyingId(reqItem.id);
    try {
      const res = await axiosClient.post(`/requests/${Number(reqItem.id)}/apply`, {
        proposed_rate: numericProposedRate,
        message: applyModal.message.trim(),
      });
      toast.success(
        res.data?.message || 'Đã gửi đơn ứng tuyển thành công! Đang chờ Phụ huynh / Học sinh duyệt.'
      );
      const createdApp = res.data?.data;
      setRequests((prev) =>
        prev.map((r) =>
          r.id === reqItem.id
            ? {
              ...r,
              already_applied: true,
              my_application: createdApp || {
                status: 'PENDING',
                proposed_rate: numericProposedRate,
                message: applyModal.message.trim(),
              },
              applications_count: (r.applications_count || 0) + 1,
            }
            : r
        )
      );
      setApplyModal({ open: false, request: null, proposed_rate: '', message: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể gửi đơn ứng tuyển.');
      fetchRequests();
    } finally {
      setApplyingId(null);
    }
  };

  const hasActiveFilters = Boolean(filters.subject || filters.grade_level || filters.ward);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Yêu cầu tìm Gia sư phù hợp tại TP. Huế
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Các yêu cầu đang mở được tự động xếp hạng theo mức độ tương thích (%) với môn dạy, khu vực
          phường và ma trận lịch rảnh của bạn.
        </p>
      </div>

      {/* Verification Warning Banner for Unverified / Pending / Rejected Tutors */}
      {profileLoaded && !isVerified && (
        <div className="mt-5 flex flex-col justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-5 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-amber-950">
                Tính năng Nhận lớp đang tạm khóa — Yêu cầu xác thực 3 lớp
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-amber-900">
                Hồ sơ của bạn đang trong quá trình hoàn tất xác thực 3 lớp. Bạn cần bổ sung ảnh thẻ
                sinh viên và chờ Quản trị viên phê duyệt để mở khóa tính năng Nhận lớp.
              </p>
            </div>
          </div>
          <Link
            to="/tutor/profile"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700"
          >
            <span>Đi tới Hồ sơ xác thực</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Filters */}
      <div className="mt-6 card flex flex-wrap items-center gap-3 p-5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
          <Filter className="h-4 w-4 text-indigo-600" />
          <span>Lọc nhanh:</span>
        </div>
        <select
          value={filters.subject}
          onChange={(e) => setFilters((f) => ({ ...f, subject: e.target.value }))}
          className="input-field w-auto min-w-[200px] py-2 text-xs"
        >
          <option value="">Tất cả 5 nhóm môn học</option>
          {SUBJECTS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={filters.grade_level}
          onChange={(e) => setFilters((f) => ({ ...f, grade_level: e.target.value }))}
          className="input-field w-auto min-w-[140px] py-2 text-xs"
        >
          <option value="">Tất cả khối lớp</option>
          {GRADE_LEVELS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
        <select
          value={filters.ward}
          onChange={(e) => setFilters((f) => ({ ...f, ward: e.target.value }))}
          className="input-field w-auto min-w-[165px] py-2 text-xs"
        >
          <option value="">Tất cả phường Huế</option>
          {HUE_WARDS.map((w) => (
            <option key={w} value={w}>
              Phường {w}
            </option>
          ))}
        </select>
      </div>

      {/* Grid List */}
      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card h-64 animate-pulse p-6" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="mt-8 card mx-auto max-w-2xl px-6 py-14 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50/80 text-indigo-600 shadow-sm">
            <Inbox className="h-8 w-8" />
          </div>
          <h2 className="mt-5 font-display text-lg font-extrabold text-slate-900">
            {hasActiveFilters
              ? 'Không tìm thấy yêu cầu phù hợp với bộ lọc'
              : 'Hiện chưa có yêu cầu tìm gia sư mới nào'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            {hasActiveFilters
              ? 'Hãy thử xóa hoặc điều chỉnh bộ lọc môn học, cấp học và khu vực phường tại TP. Huế để xem thêm các yêu cầu đang mở.'
              : 'Các yêu cầu tìm gia sư do học sinh tại Thành phố Huế đăng tải sẽ hiển thị ngay tại đây. Bạn có thể cập nhật lịch rảnh để hệ thống tự động xếp hạng tương thích tốt nhất.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => setFilters({ subject: '', grade_level: '', ward: '' })}
                className="btn-primary text-xs"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Xóa bộ lọc hiện tại</span>
              </button>
            ) : (
              <>
                <Link to="/tutor/schedule" className="btn-primary text-xs">
                  <CalendarClock className="h-4 w-4" />
                  <span>Cập nhật Ma trận lịch rảnh</span>
                </Link>
                <Link to="/tutor/classes" className="btn-secondary text-xs">
                  <span>Xem lớp đang giảng dạy</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
          {requests.map((item) => (
            <article key={item.id} className="card-hover flex h-full flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="line-clamp-2 text-base font-bold text-slate-900">{item.title}</h3>
                  {typeof item.compatibility_score === 'number' && (
                    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                      <Sparkles className="h-3.5 w-3.5" />
                      {item.compatibility_score}%
                    </span>
                  )}
                </div>

                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    Học sinh yêu cầu: <strong className="text-slate-700">{item.student_name}</strong>
                  </span>
                  {item.applications_count > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      <Users className="h-3 w-3 text-indigo-500" />
                      {item.applications_count} gia sư ứng tuyển
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700">
                    <BookOpen className="h-3.5 w-3.5 shrink-0" />
                    {item.subject} ({item.grade_level})
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                    P. {item.ward}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700">
                    <Wallet className="h-3.5 w-3.5 shrink-0" />
                    {formatCurrencyVND(item.offered_rate)}
                  </span>
                </div>

                <div className="mt-3.5 space-y-1.5 text-xs leading-relaxed text-slate-600">
                  <p className="line-clamp-2">
                    <strong className="text-slate-800">Học lực:</strong> {item.current_level}
                  </p>
                  <p className="line-clamp-2">
                    <strong className="text-slate-800">Mục tiêu:</strong> {item.learning_goal}
                  </p>
                  {Array.isArray(item.desired_schedules) && item.desired_schedules.length > 0 && (
                    <p className="flex items-center gap-1.5 pt-1 text-slate-500">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                      <span className="truncate">
                        {item.desired_schedules
                          .map((s) => `${getDayLabel(s.day_of_week)}-${getShiftLabel(s.shift)}`)
                          .join(', ')}
                      </span>
                    </p>
                  )}
                </div>

                {item.match_reasons?.length > 0 && (
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {item.match_reasons.map((r) => (
                      <span
                        key={r}
                        className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700"
                      >
                        ✓ {r}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4">
                {(() => {
                  const appStatus = item.my_application?.status;
                  const hasApplied = Boolean(item.already_applied || item.my_application);

                  if (!profileLoaded) {
                    return (
                      <button type="button" disabled className="btn-primary w-full opacity-60">
                        <span>Đang kiểm tra trạng thái xác thực...</span>
                      </button>
                    );
                  }

                  if (!isVerified) {
                    return (
                      <button
                        type="button"
                        disabled
                        className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-400"
                      >
                        <Lock className="h-4 w-4 shrink-0" />
                        <span>Cần hoàn tất xác thực 3 lớp</span>
                      </button>
                    );
                  }

                  if (hasApplied) {
                    const isRejected = appStatus === 'REJECTED';
                    const myProposed = item.my_application?.proposed_rate;
                    return (
                      <div className="space-y-1.5">
                        {myProposed && Number(myProposed) !== Number(item.offered_rate) && (
                          <p className="text-center text-[11px] font-semibold text-indigo-700">
                            Bạn đã đề xuất: {formatCurrencyVND(myProposed)}/buổi
                          </p>
                        )}
                        <button
                          type="button"
                          disabled
                          className={`inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold ${isRejected
                              ? 'border-rose-200 bg-rose-50 text-rose-600'
                              : 'border-amber-200 bg-amber-50 text-amber-800'
                            }`}
                        >
                          <Clock className="h-4 w-4 shrink-0" />
                          <span>
                            {isRejected
                              ? 'Đơn ứng tuyển chưa được chọn'
                              : 'Đã ứng tuyển • Chờ Học sinh duyệt'}
                          </span>
                        </button>
                      </div>
                    );
                  }

                  return (
                    <button
                      type="button"
                      disabled={applyingId === item.id}
                      onClick={() => openApplyModal(item)}
                      className="btn-primary w-full"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>
                        {applyingId === item.id ? 'Đang gửi đơn...' : 'Ứng tuyển nhận lớp'}
                      </span>
                    </button>
                  );
                })()}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal Gửi đơn ứng tuyển kèm đề xuất mức học phí và lời nhắn ngắn cho Học sinh */}
      {applyModal.open && applyModal.request && (
        <div
          onClick={() =>
            setApplyModal({ open: false, request: null, proposed_rate: '', message: '' })
          }
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Gửi đơn Ứng tuyển nhận lớp
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Yêu cầu: <strong className="text-slate-700">{applyModal.request.title}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setApplyModal({ open: false, request: null, proposed_rate: '', message: '' })
                }
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitApplication} className="mt-4 space-y-4">
              <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs">
                <span className="rounded-lg bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700">
                  {applyModal.request.subject} ({applyModal.request.grade_level})
                </span>
                <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700">
                  Phường {applyModal.request.ward}
                </span>
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700">
                  Tin đăng: {formatCurrencyVND(applyModal.request.offered_rate)}/buổi
                </span>
              </div>

              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Mức học phí đề xuất (VNĐ/buổi) *
                  </label>
                  {(() => {
                    const entered = Number(applyModal.proposed_rate) || 0;
                    const offered = Number(applyModal.request.offered_rate) || 0;
                    const diff = entered - offered;
                    if (!entered) return null;
                    if (diff === 0) {
                      return (
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          Bằng mức tin đăng
                        </span>
                      );
                    }
                    return (
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          diff > 0
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-indigo-50 text-indigo-700'
                        }`}
                      >
                        Thương lượng {diff > 0 ? `+${formatCurrencyVND(diff)}` : `-${formatCurrencyVND(Math.abs(diff))}`}
                      </span>
                    );
                  })()}
                </div>
                <div className="relative">
                  <Wallet className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="number"
                    min={50000}
                    max={5000000}
                    step={5000}
                    value={applyModal.proposed_rate}
                    onChange={(e) =>
                      setApplyModal((prev) => ({ ...prev, proposed_rate: e.target.value }))
                    }
                    className="input-field pl-9 font-semibold"
                    required
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-400">
                  Tự động điền theo mức tin đăng của Phụ huynh / Học sinh. Bạn có thể giữ nguyên
                  hoặc điều chỉnh để thương lượng mức học phí tham khảo/buổi.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Lời nhắn giới thiệu gửi Phụ huynh / Học sinh (không bắt buộc)
                </label>
                <textarea
                  rows={3}
                  value={applyModal.message}
                  onChange={(e) =>
                    setApplyModal((prev) => ({ ...prev, message: e.target.value }))
                  }
                  placeholder="VD: Chào em, anh/chị là sinh viên ĐH Sư phạm Huế có kinh nghiệm kèm môn này và phù hợp với khung giờ tối của em..."
                  className="input-field"
                />
                <p className="mt-1.5 text-[11px] text-slate-400">
                  Đơn ứng tuyển sẽ ở trạng thái Chờ Phụ huynh / Học sinh duyệt. Khi được duyệt, mức
                  học phí bạn đề xuất sẽ được lưu làm mức học phí tham khảo thỏa thuận của lớp.
                </p>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() =>
                    setApplyModal({ open: false, request: null, proposed_rate: '', message: '' })
                  }
                  className="btn-secondary py-2 text-xs"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={applyingId === applyModal.request.id}
                  className="btn-primary py-2 text-xs"
                >
                  <Send className="h-3.5 w-3.5" />
                  {applyingId === applyModal.request.id ? 'Đang gửi đơn...' : 'Gửi đơn ứng tuyển'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
