import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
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
  grade_level: 'THPT',
  ward: 'Thuận Hóa',
  offered_rate: 160000,
  current_level: '',
  learning_goal: '',
  desired_schedules: [
    { day_of_week: 2, shift: 'EVENING_1' },
    { day_of_week: 4, shift: 'EVENING_1' },
    { day_of_week: 6, shift: 'EVENING_1' },
  ],
  weeks: 6,
};

export default function StudentRequestsPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiPreview, setAiPreview] = useState(null);
  const [generatingReqId, setGeneratingReqId] = useState(null);
  const [respondingAppId, setRespondingAppId] = useState(null);

  useEffect(() => {
    if (!authLoading && user?.role === 'STUDENT' && user?.isProfileComplete === false) {
      toast.error(
        'Vui lòng hoàn tất thông tin hồ sơ học sinh trước khi tạo yêu cầu tìm gia sư.'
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

  const hasFormPreviewPath = Boolean(
    aiPreview &&
      !aiPreview.requestTitle &&
      Array.isArray(aiPreview.milestones) &&
      aiPreview.milestones.length > 0
  );

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    if (!hasFormPreviewPath) {
      toast.error("Vui lòng bấm 'Tạo lộ trình cá nhân' trước khi đăng yêu cầu tìm gia sư.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        subject: resolveSelectedSubject(),
      };
      const res = await axiosClient.post('/requests', payload);
      toast.success(res.data.message || 'Đăng yêu cầu tìm gia sư thành công!');
      setForm(initialForm);
      setAiPreview(null);
      fetchRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tạo yêu cầu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePreviewAiFromForm = async () => {
    if (!form.current_level.trim() || !form.learning_goal.trim()) {
      toast.error('Hãy nhập Học lực hiện tại và Mục tiêu điểm số để tạo lộ trình cá nhân.');
      return;
    }
    setAiLoading(true);
    try {
      const res = await axiosClient.post('/requests/ai-preview', {
        subject: resolveSelectedSubject(),
        grade_level: form.grade_level,
        current_level: form.current_level,
        learning_goal: form.learning_goal,
        weeks: form.weeks,
      });
      setAiPreview(res.data.data);
      toast.success('Đã tạo lộ trình cá nhân thành công!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi tạo lộ trình học tập.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateAiForRequest = async (reqItem) => {
    setGeneratingReqId(reqItem.id);
    try {
      const res = await axiosClient.post(`/requests/${reqItem.id}/ai-learning-path`, {
        weeks: 6,
      });
      setAiPreview({
        ...res.data.data,
        requestTitle: reqItem.title,
      });
      toast.success(res.data.message);
      fetchRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tạo lộ trình học tập.');
    } finally {
      setGeneratingReqId(null);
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Yêu cầu tìm gia sư &amp; Lộ trình học tập
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Đăng nhu cầu tìm gia sư tại TP. Huế và tạo lộ trình cá nhân 4–8 tuần bám sát học lực,
          mục tiêu điểm số.
        </p>
      </div>

      {/* Create Request Form + AI Timeline Preview */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={handleCreateRequest} className="card space-y-5 p-6 lg:col-span-7">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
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
              placeholder="Ví dụ: Tìm gia sư Toán lớp 12 luyện thi đại học tại Thuận Hóa"
              className="input-field"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Nhóm môn học (5 nhóm chuẩn)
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Cấp học</label>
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
                  Phường (Huế)
                </label>
                <select
                  value={form.ward}
                  onChange={(e) => setForm((f) => ({ ...f, ward: e.target.value }))}
                  className="input-field"
                >
                  {HUE_WARDS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Học phí đề xuất / buổi (VNĐ)
              </label>
              <input
                type="number"
                step={5000}
                min={80000}
                value={form.offered_rate}
                onChange={(e) => setForm((f) => ({ ...f, offered_rate: Number(e.target.value) }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Độ dài lộ trình (tuần)
              </label>
              <select
                value={form.weeks}
                onChange={(e) => setForm((f) => ({ ...f, weeks: Number(e.target.value) }))}
                className="input-field"
              >
                {[4, 5, 6, 7, 8].map((w) => (
                  <option key={w} value={w}>
                    {w} tuần học tập
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                Mục tiêu điểm số / thi cử *
              </label>
              <textarea
                rows={3}
                value={form.learning_goal}
                onChange={(e) => setForm((f) => ({ ...f, learning_goal: e.target.value }))}
                placeholder="Ví dụ: Đạt 8.5+ thi vào lớp 10 Quốc Học / THPT Quốc gia..."
                className="input-field"
                required
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700">
                Khung giờ mong muốn học trong tuần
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

          <div className="border-t border-slate-100 pt-5">
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                disabled={aiLoading}
                onClick={handlePreviewAiFromForm}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {aiLoading ? 'Đang tạo lộ trình...' : 'Tạo lộ trình cá nhân'}
              </button>
              <button
                type="submit"
                disabled={submitting || !hasFormPreviewPath}
                className={`btn-primary ${
                  !hasFormPreviewPath ? 'cursor-not-allowed opacity-50' : ''
                }`}
              >
                <PlusCircle className="h-4 w-4" />
                {submitting ? 'Đang đăng...' : 'Đăng yêu cầu tìm gia sư'}
              </button>
            </div>
            {!hasFormPreviewPath && (
              <p className="mt-2.5 text-right text-xs font-medium text-amber-700">
                Vui lòng bấm &apos;Tạo lộ trình cá nhân&apos; trước khi đăng yêu cầu tìm gia sư.
              </p>
            )}
          </div>
        </form>

        {/* Right: AI Learning Path Vertical Preview */}
        <div className="card flex flex-col bg-gradient-to-b from-blue-50/50 via-white to-white p-6 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                <Sparkles className="h-4 w-4" />
              </div>
              <span>Lộ trình cá nhân đề xuất</span>
            </div>
            {aiPreview?.source && (
              <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                {aiPreview.source.startsWith('gemini') ? 'Lộ trình cá nhân hóa' : 'Chuẩn sư phạm'}
              </span>
            )}
          </div>

          {!aiPreview ? (
            <div className="my-auto py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-400">
                <Sparkles className="h-7 w-7" />
              </div>
              <p className="mt-4 text-sm font-bold text-slate-800">Chưa có lộ trình xem trước</p>
              <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
                Điền học lực &amp; mục tiêu rồi bấm{' '}
                <strong>&apos;Tạo lộ trình cá nhân&apos;</strong> để phác thảo kế hoạch học tập
                4–8 tuần.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4 overflow-y-auto">
              {aiPreview.requestTitle && (
                <div className="text-xs font-bold text-indigo-700">
                  Yêu cầu: {aiPreview.requestTitle}
                </div>
              )}
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-xs leading-relaxed text-slate-700">
                {aiPreview.summary}
              </div>

              {/* Mini vertical timeline */}
              <div className="relative space-y-4 pl-6 before:absolute before:bottom-3 before:left-2.5 before:top-3 before:w-0.5 before:bg-indigo-200">
                {(aiPreview.milestones || []).map((m) => (
                  <div
                    key={m.week_number}
                    className="relative rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <span className="absolute -left-[22px] top-4 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white ring-4 ring-white">
                      {m.week_number}
                    </span>
                    <h4 className="text-xs font-bold text-slate-900">
                      Tuần {m.week_number}: {m.topic_title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{m.objectives}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* My Requests List */}
      <div className="mt-10">
        <h2 className="font-display text-xl font-extrabold text-slate-900">
          Danh sách yêu cầu đã đăng ({requests.length})
        </h2>

        {loading ? (
          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card h-56 animate-pulse p-6" />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <div className="mt-5 card p-10 text-center text-sm text-slate-500">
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
                        {formatCurrencyVND(reqItem.offered_rate)}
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
                            <span>
                              Gia sư đang ứng tuyển ({applications.length})
                            </span>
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
                              const isPendingApp = app.status === 'PENDING' && reqItem.status === 'OPEN';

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

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      disabled={generatingReqId === reqItem.id}
                      onClick={() => handleGenerateAiForRequest(reqItem)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {generatingReqId === reqItem.id ? 'Đang tạo...' : 'Xem lộ trình'}
                    </button>

                    {linkedClass ? (
                      <Link
                        to={`/classes/${linkedClass.id}`}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                      >
                        Vào lớp
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : reqItem.status === 'OPEN' ? (
                      <button
                        type="button"
                        onClick={() => handleToggleRequestStatus(reqItem, 'CLOSED')}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Đóng
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleRequestStatus(reqItem, 'OPEN')}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mở lại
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
