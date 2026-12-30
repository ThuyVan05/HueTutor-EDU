import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  BookOpen,
  MapPin,
  Wallet,
  Calendar,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Users,
  GraduationCap,
  Star,
  ExternalLink,
  MessageSquareQuote,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import ScheduleMatrix from '../../components/ScheduleMatrix';
import StatusBadge from '../../components/StatusBadge';
import VerifiedBadge from '../../components/VerifiedBadge';
import TutorAvatar from '../../components/TutorAvatar';
import {
  SUBJECTS,
  OTHER_SUBJECTS_LABEL,
  OTHER_SUBJECT_SUGGESTIONS,
  GRADE_LEVELS,
  HUE_WARDS,
  formatCurrencyVND,
  getDayLabel,
  getShiftLabel,
} from '../../constants/hueData';

const initialForm = {
  title: '',
  subject: 'Toán',
  custom_other_subject: '',
  grade_level: 'Lớp 10',
  ward: 'Thuận Hóa',
  offered_rate: 160000,
  current_level: '',
  learning_goal: '',
  desired_schedules: [
    { day_of_week: 2, shift: 'EVENING_1' },
    { day_of_week: 4, shift: 'EVENING_1' },
    { day_of_week: 6, shift: 'EVENING_1' },
  ],
};

export default function StudentRequestsPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [respondingAppId, setRespondingAppId] = useState(null);

  useEffect(() => {
    if (!authLoading && user?.role === 'STUDENT' && user?.isProfileComplete === false) {
      toast.error(
        'Vui lòng hoàn tất thông tin hồ sơ Học sinh / Phụ huynh trước khi tạo yêu cầu tìm gia sư.'
      );
      navigate('/student/profile', { replace: true });
    }
  }, [authLoading, user, navigate]);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/requests/mine');
      setRequests(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tải danh sách yêu cầu.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const resolveSelectedSubject = () => {
    if (form.subject === OTHER_SUBJECTS_LABEL && form.custom_other_subject.trim()) {
      return form.custom_other_subject.trim();
    }
    return form.subject;
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        subject: resolveSelectedSubject(),
      };
      const res = await axiosClient.post('/requests', payload);
      toast.success(res.data.message || 'Đăng yêu cầu tìm gia sư thành công!');
      setForm(initialForm);
      fetchRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tạo yêu cầu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleRequestStatus = async (reqItem, nextStatus) => {
    try {
      await axiosClient.put(`/requests/${reqItem.id}/status`, { status: nextStatus });
      toast.success('Đã cập nhật trạng thái yêu cầu.');
      fetchRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể cập nhật trạng thái.');
    }
  };

  const handleRespondApplication = async (appId, status) => {
    setRespondingAppId(appId);
    try {
      const res = await axiosClient.patch(`/requests/applications/${appId}`, { status });
      toast.success(res.data?.message || 'Đã cập nhật đơn ứng tuyển.');
      const createdClassId = res.data?.data?.created_class?.id;
      if (status === 'ACCEPTED' && createdClassId) {
        navigate(`/classes/${createdClassId}`);
        return;
      }
      fetchRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xử lý đơn ứng tuyển.');
    } finally {
      setRespondingAppId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Yêu cầu tìm gia sư THPT tại TP. Huế
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Đăng nhu cầu tìm gia sư cho học sinh Lớp 10, 11, 12 để các gia sư sinh viên Đại học Huế
          đã xác thực ứng tuyển. Sau khi kết nối lớp, Gia sư sẽ dùng AI chuẩn bị kế hoạch nội dung
          trọng tâm trước từng buổi học.
        </p>
      </div>

      {/* Single Clean Create Request Card */}
      <form onSubmit={handleCreateRequest} className="card mt-6 space-y-5 p-6 sm:p-8">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-4 text-base font-bold text-slate-900">
          <PlusCircle className="h-5 w-5 text-indigo-600" />
          <span>Tạo yêu cầu tìm gia sư mới</span>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Tiêu đề yêu cầu *
          </label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="Ví dụ: Tìm gia sư Toán lớp 12 ôn thi Tốt nghiệp THPT tại Thuận Hóa"
            className="input-field"
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Môn học (5 nhóm chuẩn) *
            </label>
            <select
              value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              className="input-field"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Cấp lớp (THPT) *
            </label>
            <select
              value={form.grade_level}
              onChange={(e) => setForm((f) => ({ ...f, grade_level: e.target.value }))}
              className="input-field"
            >
              {GRADE_LEVELS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Phường tại Huế *
            </label>
            <select
              value={form.ward}
              onChange={(e) => setForm((f) => ({ ...f, ward: e.target.value }))}
              className="input-field"
            >
              {HUE_WARDS.map((w) => (
                <option key={w} value={w}>
                  Phường {w}
                </option>
              ))}
            </select>
          </div>
        </div>

        {form.subject === OTHER_SUBJECTS_LABEL && (
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
            <label className="mb-1.5 block text-xs font-semibold text-indigo-900">
              Tên môn cụ thể trong nhóm Các môn học khác (tùy chọn)
            </label>
            <input
              type="text"
              value={form.custom_other_subject}
              onChange={(e) =>
                setForm((f) => ({ ...f, custom_other_subject: e.target.value }))
              }
              placeholder="VD: Tin học, Lịch sử, Địa lý, Giáo dục công dân..."
              className="input-field py-2 text-xs"
            />
            <div className="mt-2.5 flex flex-wrap gap-2">
              {OTHER_SUBJECT_SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, custom_other_subject: s }))}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    form.custom_other_subject === s
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Học phí tham khảo / buổi (VNĐ)
            </label>
            <input
              type="number"
              step={5000}
              min={80000}
              value={form.offered_rate}
              onChange={(e) => setForm((f) => ({ ...f, offered_rate: Number(e.target.value) }))}
              className="input-field"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Phổ biến tại TP. Huế: 100.000đ – 170.000đ / buổi (1,5 giờ).
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Học lực hiện tại của học sinh *
            </label>
            <textarea
              rows={3}
              value={form.current_level}
              onChange={(e) => setForm((f) => ({ ...f, current_level: e.target.value }))}
              placeholder="Mô tả điểm trung bình, phần kiến thức mạnh/yếu..."
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Mục tiêu học tập *
            </label>
            <textarea
              rows={3}
              value={form.learning_goal}
              onChange={(e) => setForm((f) => ({ ...f, learning_goal: e.target.value }))}
              placeholder="Ví dụ: Đạt 8.5+ kiểm tra học kỳ hoặc kỳ thi Tốt nghiệp THPT Quốc gia..."
              className="input-field"
              required
            />
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-700">
              Lịch rảnh mong muốn học trong tuần
            </label>
            <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
              Đã chọn {form.desired_schedules.length} khung giờ
            </span>
          </div>
          <ScheduleMatrix
            schedules={form.desired_schedules}
            onChange={(next) => setForm((f) => ({ ...f, desired_schedules: next }))}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <p className="text-xs text-slate-500">
            Sau khi duyệt gia sư ứng tuyển, Gia sư sẽ chủ động chuẩn bị kế hoạch từng buổi học
            (có hỗ trợ AI) ngay trong không gian lớp.
          </p>
          <button type="submit" disabled={submitting} className="btn-primary px-6 py-2.5">
            <PlusCircle className="h-4 w-4" />
            <span>{submitting ? 'Đang đăng yêu cầu...' : 'Đăng yêu cầu tìm gia sư'}</span>
          </button>
        </div>
      </form>

      {/* My Requests List */}
      <div className="mt-10">
        <h2 className="font-display text-xl font-extrabold text-slate-900">
          Danh sách yêu cầu đã đăng ({requests.length})
        </h2>

        {loading ? (
          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
            {[1, 2].map((i) => (
              <div key={i} className="card h-56 animate-pulse p-6" />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <div className="card mt-5 p-10 text-center text-sm text-slate-500">
            Bạn chưa đăng yêu cầu tìm gia sư nào.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            {requests.map((reqItem) => {
              const linkedClass = reqItem.classes?.[0];
              const applications = reqItem.applications || [];
              const pendingApps = applications.filter((a) => a.status === 'PENDING');

              return (
                <article
                  key={reqItem.id}
                  className="card-hover flex h-full flex-col justify-between p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="line-clamp-2 text-base font-bold text-slate-900">
                        {reqItem.title}
                      </h3>
                      <StatusBadge status={reqItem.status} />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700">
                        <BookOpen className="h-3.5 w-3.5 shrink-0" />
                        {reqItem.subject} ({reqItem.grade_level})
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                        P. {reqItem.ward}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700">
                        <Wallet className="h-3.5 w-3.5 shrink-0" />
                        {formatCurrencyVND(reqItem.offered_rate)}/buổi
                      </span>
                    </div>

                    <div className="mt-3.5 space-y-1.5 text-xs leading-relaxed text-slate-600">
                      <p className="line-clamp-2">
                        <strong className="text-slate-800">Học lực:</strong> {reqItem.current_level}
                      </p>
                      <p className="line-clamp-2">
                        <strong className="text-slate-800">Mục tiêu:</strong> {reqItem.learning_goal}
                      </p>
                      {Array.isArray(reqItem.desired_schedules) &&
                        reqItem.desired_schedules.length > 0 && (
                          <p className="flex items-center gap-1.5 pt-1 text-slate-500">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                            <span className="truncate">
                              {reqItem.desired_schedules
                                .map((s) => `${getDayLabel(s.day_of_week)}-${getShiftLabel(s.shift)}`)
                                .join(', ')}
                            </span>
                          </p>
                        )}
                    </div>

                    {/* Danh sách Gia sư đang ứng tuyển */}
                    {(reqItem.status === 'OPEN' || applications.length > 0) && (
                      <div className="mt-4 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-950">
                            <Users className="h-4 w-4 text-indigo-600" />
                            <span>Gia sư đang ứng tuyển ({applications.length})</span>
                          </span>
                          {pendingApps.length > 0 && reqItem.status === 'OPEN' && (
                            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                              {pendingApps.length} đơn chờ duyệt
                            </span>
                          )}
                        </div>

                        {applications.length === 0 ? (
                          <p className="mt-2 text-xs leading-relaxed text-slate-500">
                            Chưa có gia sư nào ứng tuyển yêu cầu này. Các gia sư sinh viên Đại học
                            Huế đã xác thực sẽ gửi đơn ứng tuyển tại đây.
                          </p>
                        ) : (
                          <div className="mt-3 space-y-3">
                            {applications.map((app) => {
                              const tutor = app.tutor || {};
                              const tutorName = tutor.user?.full_name || 'Gia sư ĐH Huế';
                              const isPendingApp =
                                app.status === 'PENDING' && reqItem.status === 'OPEN';

                              return (
                                <div
                                  key={app.id}
                                  className={`rounded-xl border bg-white p-3.5 shadow-sm ${
                                    app.status === 'ACCEPTED'
                                      ? 'border-emerald-200 bg-emerald-50/30'
                                      : app.status === 'REJECTED'
                                        ? 'border-slate-200 opacity-75'
                                        : 'border-indigo-200/80'
                                  }`}
                                >
                                  <div className="flex items-start gap-3">
                                    <TutorAvatar
                                      avatarUrl={tutor.avatar_url}
                                      fullName={tutorName}
                                      sizeClass="w-11 h-11"
                                      textSizeClass="text-sm"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <p className="truncate text-sm font-bold text-slate-900">
                                          {tutorName}
                                        </p>
                                        <StatusBadge
                                          status={
                                            app.status === 'PENDING'
                                              ? 'PENDING_APPROVAL'
                                              : app.status
                                          }
                                        />
                                      </div>

                                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                                        <VerifiedBadge
                                          status={tutor.verification_status}
                                          compact
                                        />
                                        {Number(tutor.total_reviews ?? 0) > 0 &&
                                        Number(tutor.reputation_score ?? 0) > 0 ? (
                                          <span className="inline-flex items-center gap-0.5 font-bold text-amber-600">
                                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                            {Number(tutor.reputation_score).toFixed(1)} (
                                            {tutor.total_reviews} đánh giá)
                                          </span>
                                        ) : (
                                          <span className="inline-flex items-center gap-0.5 font-medium text-slate-400">
                                            <Star className="h-3.5 w-3.5 text-slate-400" />
                                            0.0 (Chưa có đánh giá)
                                          </span>
                                        )}
                                      </div>

                                      <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-600">
                                        <GraduationCap className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                                        <span className="truncate">
                                          <strong>{tutor.university || 'Đại học Huế'}</strong>
                                          {tutor.major ? ` — ${tutor.major}` : ''}
                                        </span>
                                      </p>

                                      {(() => {
                                        const proposedRate =
                                          Number(app.proposed_rate) || Number(reqItem.offered_rate) || 0;
                                        const offeredRate = Number(reqItem.offered_rate) || 0;
                                        const diff = proposedRate - offeredRate;
                                        return (
                                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                                            <span
                                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-bold ${
                                                diff > 0
                                                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                                                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                              }`}
                                            >
                                              <Wallet className="h-3.5 w-3.5 shrink-0" />
                                              <span>
                                                Học phí đề xuất: {formatCurrencyVND(proposedRate)}/buổi
                                              </span>
                                            </span>
                                            {diff === 0 ? (
                                              <span className="text-[11px] font-medium text-emerald-700">
                                                (Khớp mức tin đăng)
                                              </span>
                                            ) : (
                                              <span
                                                className={`text-[11px] font-semibold ${
                                                  diff > 0 ? 'text-amber-700' : 'text-indigo-700'
                                                }`}
                                              >
                                                ({diff > 0 ? `+${formatCurrencyVND(diff)}` : `-${formatCurrencyVND(Math.abs(diff))}`} so với tin đăng)
                                              </span>
                                            )}
                                          </div>
                                        );
                                      })()}

                                      {app.message && (
                                        <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2 text-xs leading-relaxed text-slate-600">
                                          <MessageSquareQuote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
                                          <span>{app.message}</span>
                                        </div>
                                      )}

                                      <div className="mt-3 flex flex-wrap items-center gap-2">
                                        <Link
                                          to={`/tutors/${tutor.id}`}
                                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                                        >
                                          <ExternalLink className="h-3.5 w-3.5" />
                                          <span>Xem hồ sơ</span>
                                        </Link>

                                        {isPendingApp && (
                                          <>
                                            <button
                                              type="button"
                                              disabled={respondingAppId === app.id}
                                              onClick={() =>
                                                handleRespondApplication(app.id, 'ACCEPTED')
                                              }
                                              className="btn-success px-3 py-1.5 text-xs"
                                            >
                                              <CheckCircle2 className="h-3.5 w-3.5" />
                                              <span>
                                                {respondingAppId === app.id
                                                  ? 'Đang mở lớp...'
                                                  : 'Duyệt & Mở lớp học thử'}
                                              </span>
                                            </button>
                                            <button
                                              type="button"
                                              disabled={respondingAppId === app.id}
                                              onClick={() =>
                                                handleRespondApplication(app.id, 'REJECTED')
                                              }
                                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                                            >
                                              <XCircle className="h-3.5 w-3.5" />
                                              <span>Từ chối</span>
                                            </button>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
                    {linkedClass ? (
                      <Link
                        to={`/classes/${linkedClass.id}`}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                      >
                        Vào không gian lớp
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : reqItem.status === 'OPEN' ? (
                      <button
                        type="button"
                        onClick={() => handleToggleRequestStatus(reqItem, 'CLOSED')}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Đóng yêu cầu
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleRequestStatus(reqItem, 'OPEN')}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mở lại yêu cầu
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
