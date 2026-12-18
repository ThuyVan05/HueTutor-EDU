import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ArrowRight, Wallet, CheckCircle2, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient';
import StatusBadge from '../../components/StatusBadge';
import VerifiedBadge from '../../components/VerifiedBadge';
import { formatCurrencyVND, formatDateVN } from '../../constants/hueData';

export default function StudentClassesPage() {
  const [classes, setClasses] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const fetchClasses = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/classes', {
        params: statusFilter !== 'ALL' ? { status: statusFilter } : {},
      });
      setClasses(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tải danh sách lớp học.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, [statusFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Không gian Lớp học của tôi
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Theo dõi lộ trình học tập từng tuần, xác nhận điểm danh, xem bảng kê học phí và đánh
            giá gia sư.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {[
            { value: 'ALL', label: 'Tất cả' },
            { value: 'TRIAL', label: 'Học thử' },
            { value: 'ACTIVE', label: 'Chính thức' },
            { value: 'COMPLETED', label: 'Hoàn thành' },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                statusFilter === tab.value
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card h-64 animate-pulse p-6" />
          ))}
        </div>
      ) : classes.length === 0 ? (
        <div className="mt-6 card p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-base font-bold text-slate-900">Chưa có lớp học nào</p>
          <p className="mt-1 text-sm text-slate-500">
            Hãy tìm gia sư sinh viên Đại học Huế phù hợp và đặt lịch học thử 1 buổi.
          </p>
          <Link to="/" className="btn-primary mt-5">
            Tìm gia sư ngay
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
          {classes.map((cls) => (
            <article key={cls.id} className="card-hover flex h-full flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-extrabold text-slate-900">
                      {cls.subject} — {cls.grade_level}
                    </h3>
                    <p className="mt-1 truncate text-xs font-semibold text-indigo-600">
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

                <div className="mt-3">
                  <VerifiedBadge status={cls.tutor?.verification_status} compact />
                </div>

                {/* Progress Bar */}
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                    <span>Tiến độ lộ trình</span>
                    <span className="text-indigo-600">
                      {cls.summary_stats?.completed_milestones || 0}/
                      {cls.summary_stats?.total_milestones || 0} tuần (
                      {cls.summary_stats?.progress_percent || 0}%)
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all"
                      style={{ width: `${cls.summary_stats?.progress_percent || 0}%` }}
                    />
                  </div>
                </div>

                {/* Metrics */}
                <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <p className="text-[11px] text-slate-400">Đã duyệt</p>
                    <p className="mt-0.5 flex items-center gap-1 font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{cls.summary_stats?.confirmed_sessions || 0}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Chờ duyệt</p>
                    <p className="mt-0.5 flex items-center gap-1 font-bold text-amber-600">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>{cls.summary_stats?.pending_sessions || 0}</span>
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Tạm tính</p>
                    <p className="mt-0.5 flex items-center gap-1 truncate font-bold text-slate-900">
                      <Wallet className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                      <span className="truncate">
                        {formatCurrencyVND(cls.summary_stats?.estimated_tuition || 0)}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                <span className="text-xs text-slate-400">
                  Học thử: {formatDateVN(cls.trial_date)}
                </span>
                <Link to={`/classes/${cls.id}`} className="btn-primary py-2 text-xs">
                  <span>Vào lớp</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
