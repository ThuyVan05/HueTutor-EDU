import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  BookOpen,
  ClipboardList,
  Wallet,
  Calendar,
  UserCheck,
  AlertCircle,
  ArrowRight,
  Star,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient';
import VerifiedBadge from '../../components/VerifiedBadge';
import { formatCurrencyVND } from '../../constants/hueData';

export default function TutorDashboard() {
  const [profile, setProfile] = useState(null);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [pRes, cRes] = await Promise.all([
          axiosClient.get('/tutors/me/profile'),
          axiosClient.get('/classes'),
        ]);
        setProfile(pRes.data.data);
        setClasses((cRes.data.data || []).slice(0, 4));
      } catch (err) {
        toast.error(err.response?.data?.message || 'Không thể tải dữ liệu gia sư.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="card h-64 animate-pulse p-6" />
      </div>
    );
  }

  const stats = profile?.stats || {};

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-extrabold text-slate-900">
              Xin chào Gia sư, {profile?.user?.full_name}
            </h1>
            <VerifiedBadge status={profile?.verification_status} compact />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {profile?.university || 'Đại học Huế'} {profile?.major ? `• ${profile.major}` : ''}{' '}
            {profile?.student_code ? `• MSSV: ${profile.student_code}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/tutor/schedule" className="btn-secondary">
            <Calendar className="h-4 w-4" />
            Lịch rảnh 7×3
          </Link>
          <Link to="/tutor/requests" className="btn-primary">
            <ClipboardList className="h-4 w-4" />
            Xem lớp tìm gia sư ({stats.open_requests || 0})
          </Link>
        </div>
      </div>

      {/* Verification Callout */}
      {profile?.verification_status !== 'VERIFIED' && (
        <div
          className={`mt-6 flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${
            profile?.verification_status === 'REJECTED'
              ? 'border-rose-200 bg-rose-50 text-rose-900'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="text-sm">
              <p className="font-bold">
                {profile?.verification_status === 'PENDING'
                  ? 'Thẻ sinh viên của bạn đang chờ Quản trị viên kiểm duyệt'
                  : profile?.verification_status === 'REJECTED'
                    ? 'Hồ sơ xác thực thẻ sinh viên bị từ chối'
                    : 'Bạn chưa hoàn tất xác thực thẻ sinh viên Đại học Huế'}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed">
                {profile?.verification_status === 'REJECTED' && profile?.reject_reason
                  ? `Lý do: ${profile.reject_reason}. Hãy tải lại ảnh thẻ sinh viên rõ nét.`
                  : 'Cập nhật MSSV, email .edu.vn và ảnh thẻ sinh viên để nhận huy hiệu xác thực và nhận lớp từ Học sinh.'}
              </p>
            </div>
          </div>
          <Link to="/tutor/profile" className="btn-primary shrink-0 py-2 text-xs">
            <UserCheck className="h-4 w-4" />
            Cập nhật &amp; Tải thẻ SV
          </Link>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Lớp phụ trách
            </span>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <BookOpen className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-slate-900">
            {stats.active_classes || 0}
            <span className="ml-2 text-sm font-semibold text-amber-600">
              (+{stats.trial_classes || 0} thử)
            </span>
          </p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Số buổi đã xác nhận
            </span>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <BookOpen className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-emerald-700">
            {stats.confirmed_sessions || 0}
            <span className="ml-1.5 text-sm font-semibold text-slate-400">buổi</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">Đã được Phụ huynh / Học sinh xác nhận</p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Điểm đánh giá TB
            </span>
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                (profile?.total_reviews || 0) > 0 && Number(profile?.reputation_score || 0) > 0
                  ? 'bg-amber-50 text-amber-500'
                  : 'bg-slate-100 text-slate-400'
              }`}
            >
              <Star
                className={`h-5 w-5 ${
                  (profile?.total_reviews || 0) > 0 && Number(profile?.reputation_score || 0) > 0
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-slate-400'
                }`}
              />
            </div>
          </div>
          {(profile?.total_reviews || 0) > 0 && Number(profile?.reputation_score || 0) > 0 ? (
            <>
              <p className="mt-3 font-display text-3xl font-extrabold text-slate-900">
                {Number(profile.reputation_score).toFixed(1)}
                <span className="text-base font-semibold text-slate-400"> / 5.0</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                ({profile.total_reviews} đánh giá từ Học sinh)
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 font-display text-3xl font-extrabold text-slate-400">0.0</p>
              <p className="mt-1 text-xs text-slate-400">Chưa có đánh giá</p>
            </>
          )}
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Lịch rảnh tuần
            </span>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-slate-900">
            {profile?.availability_schedules?.length || 0}
            <span className="ml-1.5 text-sm font-medium text-slate-400">buổi</span>
          </p>
        </div>
      </div>

      {/* Recent Classes */}
      <div className="mt-8 card p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">Lớp học đang phụ trách</h2>
          <Link
            to="/tutor/classes"
            className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-bold text-indigo-600 hover:underline"
          >
            Xem tất cả <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {classes.length === 0 ? (
          <div className="mt-5 rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500">
            Bạn chưa phụ trách lớp học nào. Hãy xem danh sách yêu cầu tìm gia sư tại TP. Huế!
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {classes.map((cls) => (
              <Link
                key={cls.id}
                to={`/classes/${cls.id}`}
                className="rounded-xl border border-slate-200 p-4 transition-all hover:border-indigo-300 hover:bg-indigo-50/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {cls.subject} ({cls.grade_level}) — HS. {cls.student?.user?.full_name}
                  </p>
                  <span className="shrink-0 whitespace-nowrap rounded-lg bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                    {cls.summary_stats?.progress_percent || 0}%
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  Phường {cls.student?.ward || 'TP. Huế'} •{' '}
                  {cls.summary_stats?.confirmed_sessions || 0} buổi xác nhận •{' '}
                  {formatCurrencyVND(cls.rate_per_session)}/buổi
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
