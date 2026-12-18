import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  GraduationCap,
  MapPin,
  Star,
  Calendar,
  Sparkles,
  CheckCircle2,
  BookOpen,
  BadgeCheck,
  Clock,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import VerifiedBadge from '../components/VerifiedBadge';
import TutorAvatar from '../components/TutorAvatar';
import ScheduleMatrix from '../components/ScheduleMatrix';
import StudentProfileWarningBanner from '../components/StudentProfileWarningBanner';
import {
  formatCurrencyVND,
  formatDateVN,
  SUBJECTS,
  GRADE_LEVELS,
  DAYS_OF_WEEK,
  SHIFTS,
  SHIFT_SORT_ORDER,
} from '../constants/hueData';

function sortSchedules(list = []) {
  return [...list].sort(
    (a, b) =>
      Number(a.day_of_week) - Number(b.day_of_week) ||
      (SHIFT_SORT_ORDER[a.shift] || 9) - (SHIFT_SORT_ORDER[b.shift] || 9)
  );
}

function formatSlotFull(slot) {
  const dayObj = DAYS_OF_WEEK.find((d) => d.value === Number(slot.day_of_week));
  const shiftObj = SHIFTS.find((s) => s.value === slot.shift);
  const timePart = shiftObj?.time ? ` (${shiftObj.time})` : '';
  return `${dayObj?.label || `Thứ ${slot.day_of_week}`} • ${shiftObj?.label || slot.shift}${timePart}`;
}

export default function TutorDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [tutor, setTutor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [bookingForm, setBookingForm] = useState({
    subject: '',
    grade_level: 'THPT',
    trial_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    agreed_schedules: [],
    current_level: '',
    learning_goal: '',
    weeks: 6,
    auto_generate_path: true,
  });

  useEffect(() => {
    const fetchTutor = async () => {
      setLoading(true);
      try {
        const res = await axiosClient.get(`/tutors/${id}`);
        const data = res.data.data;
        setTutor(data);
        setBookingForm((prev) => ({
          ...prev,
          subject: data.subjects?.[0] || 'Toán',
          grade_level: data.grade_levels?.[0] || 'THPT',
        }));
      } catch (err) {
        toast.error(err.response?.data?.message || 'Không tìm thấy gia sư.');
      } finally {
        setLoading(false);
      }
    };
    fetchTutor();
  }, [id]);

  const handleBookTrial = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error('Vui lòng đăng nhập bằng tài khoản Học sinh để đặt lịch học thử.');
      navigate('/login');
      return;
    }
    if (user.role !== 'STUDENT') {
      toast.error('Chỉ tài khoản Học sinh mới có thể đặt lịch học thử.');
      return;
    }
    if (user.isProfileComplete === false) {
      toast.error(
        'Vui lòng cập nhật đầy đủ thông tin hồ sơ học sinh (số điện thoại, cấp lớp, phường/xã và địa chỉ cụ thể tại Huế) trước khi đặt lịch học thử.'
      );
      navigate('/student/profile');
      return;
    }
    if (
      (tutor?.availability_schedules?.length || 0) > 0 &&
      bookingForm.agreed_schedules.length === 0
    ) {
      toast.error(
        'Vui lòng bấm chọn ít nhất 1 ca học từ Ma trận lịch rảnh của gia sư để chốt lịch học cố định.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await axiosClient.post('/classes/trial', {
        tutor_id: tutor.id,
        ...bookingForm,
        agreed_schedules: sortSchedules(bookingForm.agreed_schedules),
      });
      toast.success(res.data.message || 'Đặt lịch học thử thành công!');
      navigate(`/classes/${res.data.data.id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể đặt lịch học thử.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="card h-96 animate-pulse p-8" />
      </div>
    );
  }

  if (!tutor) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-900">Không tìm thấy hồ sơ gia sư</h2>
        <Link to="/" className="btn-primary mt-4">
          Quay lại trang tìm kiếm
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <StudentProfileWarningBanner className="mb-6" />

      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay lại danh sách gia sư
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Profile Column */}
        <div className="space-y-6 lg:col-span-8">
          <div className="card p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <TutorAvatar
                avatarUrl={tutor.avatar_url}
                fullName={tutor.full_name}
                sizeClass="w-20 h-20"
                textSizeClass="text-2xl"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="font-display text-2xl font-extrabold text-slate-900">
                    {tutor.full_name}
                  </h1>
                  <div className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-bold text-indigo-700">
                    <Sparkles className="h-4 w-4" />
                    Tương thích {tutor.compatibility_score}%
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <VerifiedBadge status={tutor.verification_status} />
                  {(() => {
                    const totalReviews = Number(
                      tutor.total_reviews ?? tutor.review_count ?? tutor.reviews?.length ?? 0
                    );
                    const ratingAvg = Number(tutor.rating_avg ?? tutor.reputation_score ?? 0);
                    const hasReviews = totalReviews > 0 && ratingAvg > 0;
                    return hasReviews ? (
                      <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-600">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                        <span>{ratingAvg.toFixed(1)}</span>
                        <span className="text-xs font-medium text-slate-500">
                          ({totalReviews} đánh giá)
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-sm font-medium text-slate-400">
                        <Star className="h-4 w-4 text-slate-400" />
                        <span>0.0 (Chưa có đánh giá)</span>
                      </span>
                    );
                  })()}
                  <span className="text-xs font-medium text-slate-400">
                    • {tutor.classes_count || 0} lớp đã nhận
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2.5 text-sm text-slate-600 sm:grid-cols-2">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 shrink-0 text-indigo-600" />
                    <span>
                      <strong>{tutor.university || 'Đại học Huế'}</strong>
                      {tutor.major ? ` — ${tutor.major}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>
                      MSSV:{' '}
                      <strong className="font-mono">{tutor.student_code || 'Đang cập nhật'}</strong>
                    </span>
                  </div>
                  <div className="flex items-start gap-2 sm:col-span-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-slate-500">Khu vực dạy tại TP. Huế:</span>
                      {(tutor.wards?.length ? tutor.wards : ['Trung tâm TP. Huế']).map((w) => (
                        <span
                          key={w}
                          className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700"
                        >
                          Phường {w}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Giới thiệu &amp; Kinh nghiệm giảng dạy
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {tutor.bio ||
                  'Gia sư sinh viên Đại học Huế tận tâm, giảng dạy bám sát chương trình phổ thông.'}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {(tutor.subjects || []).map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {s}
                  </span>
                ))}
                {(tutor.grade_levels || []).map((g) => (
                  <span
                    key={g}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    Cấp {g}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Availability Matrix (Interactive for Student to pick weekly fixed schedule) */}
          <div className="card p-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Ma trận Lịch rảnh &amp; Chọn lịch học cố định (T2 – CN)
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  {user && user.role !== 'STUDENT'
                    ? 'Hiển thị các khung giờ sinh viên có thể sắp xếp dạy kèm tại TP. Huế.'
                    : 'Bấm chọn 1 hoặc nhiều ô màu xanh (Rảnh) bên dưới để đăng ký làm lịch học cố định hàng tuần của lớp. Các ô gia sư bận đã được khóa mờ.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {bookingForm.agreed_schedules.length > 0 && (
                  <span className="whitespace-nowrap rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-200">
                    Đã chọn {bookingForm.agreed_schedules.length} ca/tuần
                  </span>
                )}
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Calendar className="h-5 w-5" />
                </div>
              </div>
            </div>

            <ScheduleMatrix
              availableSchedules={tutor.availability_schedules || []}
              schedules={bookingForm.agreed_schedules}
              onChange={(next) =>
                setBookingForm((f) => ({ ...f, agreed_schedules: sortSchedules(next) }))
              }
              readOnly={Boolean(user && user.role !== 'STUDENT')}
            />

            <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded border border-indigo-600 bg-indigo-600" />
                <strong className="text-slate-700">Đã chọn làm lịch học</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded border border-emerald-300 bg-emerald-50" />
                <span>Gia sư rảnh (bấm để chọn)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded border border-slate-200 bg-slate-100" />
                <span>Gia sư bận (đã khóa)</span>
              </span>
            </div>
          </div>

          {/* Reviews */}
          <div className="card p-6">
            <h2 className="text-base font-bold text-slate-900">
              Đánh giá uy tín từ Học sinh ({tutor.reviews?.length || 0})
            </h2>
            {!tutor.reviews || tutor.reviews.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Chưa có đánh giá công khai nào cho gia sư này.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {tutor.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-slate-900">
                            {rev.reviewer?.full_name}
                          </p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              rev.review_type === 'FINAL'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-indigo-50 text-indigo-700'
                            }`}
                          >
                            {rev.review_type === 'FINAL'
                              ? 'Tổng kết khóa học'
                              : rev.period_label || 'Đánh giá định kỳ'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Lớp {rev.class?.subject} ({rev.class?.grade_level}) •{' '}
                          {formatDateVN(rev.created_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-4 w-4 ${
                              i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sticky Booking Trial Form */}
        <div className="lg:col-span-4">
          <div className="card sticky top-24 p-6">
            <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Học phí dự kiến
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-indigo-700">
                  {formatCurrencyVND(tutor.hourly_rate)}
                </p>
              </div>
              <span className="whitespace-nowrap rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                1 buổi (1.5 giờ)
              </span>
            </div>

            <h3 className="mt-4 text-base font-bold text-slate-900">
              Đặt lịch Học thử 1 buổi (TRIAL)
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Trải nghiệm thực tế 1 buổi học thử trước khi bấm Chốt mở lớp chính thức.
            </p>

            <form onSubmit={handleBookTrial} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Môn học</label>
                <select
                  value={bookingForm.subject}
                  onChange={(e) => setBookingForm((f) => ({ ...f, subject: e.target.value }))}
                  className="input-field"
                  required
                >
                  {(tutor.subjects?.length > 0 ? tutor.subjects : SUBJECTS).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Cấp học
                  </label>
                  <select
                    value={bookingForm.grade_level}
                    onChange={(e) =>
                      setBookingForm((f) => ({ ...f, grade_level: e.target.value }))
                    }
                    className="input-field"
                  >
                    {(tutor.grade_levels?.length > 0 ? tutor.grade_levels : GRADE_LEVELS).map(
                      (g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Ngày học thử
                  </label>
                  <input
                    type="date"
                    value={bookingForm.trial_date}
                    onChange={(e) => setBookingForm((f) => ({ ...f, trial_date: e.target.value }))}
                    className="input-field"
                    required
                  />
                </div>
              </div>

              {/* Agreed Weekly Schedules Summary */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Clock className="h-3.5 w-3.5 text-indigo-600" />
                    Lịch học cố định đã chọn
                  </span>
                  <span className="text-[11px] font-semibold text-indigo-600">
                    {bookingForm.agreed_schedules.length} ca/tuần
                  </span>
                </div>
                {bookingForm.agreed_schedules.length === 0 ? (
                  <p className="mt-1.5 text-[11px] leading-relaxed text-amber-700">
                    {(tutor.availability_schedules?.length || 0) > 0
                      ? 'Hãy bấm chọn các ô "Rảnh" ở Ma trận lịch rảnh bên trái để chốt lịch học hàng tuần.'
                      : 'Gia sư chưa thiết lập lịch rảnh mẫu; hai bên sẽ thỏa thuận lịch sau khi đặt.'}
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {sortSchedules(bookingForm.agreed_schedules).map((slot) => (
                      <span
                        key={`${slot.day_of_week}-${slot.shift}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-bold text-indigo-700"
                      >
                        {formatSlotFull(slot)}
                        <button
                          type="button"
                          onClick={() =>
                            setBookingForm((f) => ({
                              ...f,
                              agreed_schedules: f.agreed_schedules.filter(
                                (s) =>
                                  !(
                                    Number(s.day_of_week) === Number(slot.day_of_week) &&
                                    s.shift === slot.shift
                                  )
                              ),
                            }))
                          }
                          className="ml-0.5 rounded p-0.5 text-indigo-500 hover:bg-indigo-100 hover:text-indigo-800"
                          title="Bỏ chọn ca này"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Học lực hiện tại của học sinh
                </label>
                <textarea
                  rows={2}
                  value={bookingForm.current_level}
                  onChange={(e) => setBookingForm((f) => ({ ...f, current_level: e.target.value }))}
                  placeholder="Ví dụ: Học lực khá (~7.0), cần củng cố hình học..."
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Mục tiêu điểm số / thi cử
                </label>
                <textarea
                  rows={2}
                  value={bookingForm.learning_goal}
                  onChange={(e) => setBookingForm((f) => ({ ...f, learning_goal: e.target.value }))}
                  placeholder="Ví dụ: Đạt 8.5+ thi vào lớp 10 hoặc thi THPT..."
                  className="input-field"
                />
              </div>

              <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/60 p-3.5">
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={bookingForm.auto_generate_path}
                    onChange={(e) =>
                      setBookingForm((f) => ({ ...f, auto_generate_path: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-indigo-400 text-indigo-600"
                  />
                  <span className="text-xs leading-relaxed text-indigo-950">
                    <strong>Tự động tạo lộ trình cá nhân</strong> ngay khi đặt lịch học thử
                  </span>
                </label>
                {bookingForm.auto_generate_path && (
                  <div className="mt-2.5 flex items-center justify-between gap-2 pl-6">
                    <span className="text-xs font-medium text-indigo-700">Độ dài lộ trình:</span>
                    <select
                      value={bookingForm.weeks}
                      onChange={(e) =>
                        setBookingForm((f) => ({ ...f, weeks: Number(e.target.value) }))
                      }
                      className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-semibold text-indigo-800"
                    >
                      {[4, 5, 6, 7, 8].map((w) => (
                        <option key={w} value={w}>
                          {w} tuần
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                <CheckCircle2 className="h-4 w-4" />
                {submitting ? 'Đang tạo lớp học thử & lộ trình...' : 'Xác nhận đặt lịch Học thử'}
              </button>

              {!user && (
                <p className="text-center text-xs text-slate-500">
                  Cần đăng nhập tài khoản Học sinh để đặt lịch.{' '}
                  <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
                    Đăng nhập ngay
                  </Link>
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
