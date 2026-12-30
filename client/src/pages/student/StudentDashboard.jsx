import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  ClipboardList,
  Clock,
  CheckCircle2,
  Sparkles,
  Search,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient';
import StatusBadge from '../../components/StatusBadge';
import StudentProfileWarningBanner from '../../components/StudentProfileWarningBanner';
import { formatCurrencyVND } from '../../constants/hueData';

export default function StudentDashboard() {
  const [profile, setProfile] = useState(null);
  const [recentClasses, setRecentClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [profileRes, classesRes] = await Promise.all([
        axiosClient.get('/students/me/profile'),
        axiosClient.get('/classes'),
      ]);
      setProfile(profileRes.data.data);
      setRecentClasses((classesRes.data.data || []).slice(0, 6));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tải bảng điều khiển học sinh.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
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
      <StudentProfileWarningBanner className="mb-6" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Xin chào, {profile?.user?.full_name}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
            <MapPin className="h-4 w-4 text-blue-600" />
            Phường {profile?.ward || 'Thuận Hóa'}, TP. Huế • Học sinh{' '}
            {profile?.student_grade || 'THPT'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/" className="btn-secondary">
            <Search className="h-4 w-4" />
            Tìm gia sư ĐH Huế
          </Link>
          <Link to="/student/requests" className="btn-primary">
            <Sparkles className="h-4 w-4" />
            Tạo yêu cầu &amp; Lộ trình học tập
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Lớp đang học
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
              Yêu cầu đang mở
            </span>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <ClipboardList className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-slate-900">
            {stats.open_requests || 0}
          </p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Điểm danh chờ duyệt
            </span>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-amber-600">
            {stats.pending_attendances || 0}
          </p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Số buổi đã xác nhận
            </span>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-emerald-700">
            {stats.confirmed_sessions || 0}
            <span className="ml-1.5 text-sm font-semibold text-slate-400">buổi</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Hai bên tự đối soát trực tiếp theo số buổi thực học
          </p>
        </div>
      </div>

      {/* Main Content — Full Width Recent Classes */}
      <div className="mt-8 w-full">
        <div className="card w-full p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Lớp học gần đây của tôi</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Theo dõi nhanh tiến độ buổi học và lịch sử xác nhận điểm danh từng lớp.
              </p>
            </div>
            <Link
              to="/student/classes"
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-bold text-indigo-600 hover:underline"
            >
              Xem tất cả <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentClasses.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 p-10 text-center">
              <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-bold text-slate-800">Bạn chưa có lớp học nào</p>
              <p className="mt-1 text-xs text-slate-500">
                Hãy tìm gia sư sinh viên Đại học Huế đã xác thực và đặt lịch học thử ngay!
              </p>
              <Link to="/" className="btn-primary mt-4 text-xs">
                <Search className="h-4 w-4" />
                Khám phá gia sư ngay
              </Link>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {recentClasses.map((cls) => (
                <Link
                  key={cls.id}
                  to={`/classes/${cls.id}`}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:border-indigo-300 hover:bg-indigo-50/20 hover:shadow-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-base font-bold text-slate-900">
                          {cls.subject} ({cls.grade_level})
                        </p>
                        <p className="mt-0.5 truncate text-xs font-semibold text-indigo-600">
                          GS. {cls.tutor?.user?.full_name} ({cls.tutor?.university || 'ĐH Huế'})
                        </p>
                      </div>
                      <StatusBadge
                        status={
                          cls.status === 'TRIAL' && !cls.trial_confirmed
                            ? 'TRIAL_UNCONFIRMED'
                            : cls.status
                        }
                      />
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                        <span>Tiến độ lộ trình</span>
                        <span className="text-indigo-600">
                          {cls.summary_stats?.progress_percent || 0}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all"
                          style={{ width: `${cls.summary_stats?.progress_percent || 0}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                    <span className="text-slate-500">
                      {cls.summary_stats?.confirmed_sessions || 0} buổi xác nhận
                      {cls.summary_stats?.pending_sessions > 0 && (
                        <span className="ml-2 font-semibold text-amber-600">
                          ({cls.summary_stats.pending_sessions} chờ duyệt)
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-xs font-bold text-indigo-700">
                      Tham khảo: {formatCurrencyVND(cls.rate_per_session)}/buổi
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
