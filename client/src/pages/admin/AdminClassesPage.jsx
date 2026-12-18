import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Search,
  Eye,
  X,
  GraduationCap,
  MapPin,
  CalendarCheck2,
  CalendarClock,
  Wallet,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient';
import StatusBadge from '../../components/StatusBadge';
import TutorAvatar from '../../components/TutorAvatar';
import {
  formatCurrencyVND,
  formatDateVN,
  getShiftLabel,
} from '../../constants/hueData';

const STATUS_TABS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'TRIAL', label: 'Học thử' },
  { value: 'ACTIVE', label: 'Đang học chính thức' },
  { value: 'COMPLETED', label: 'Hoàn thành' },
];

const SCHEDULE_CHANGE_STATUS_STYLES = {
  PENDING: {
    label: 'Chờ duyệt',
    className: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  APPROVED: {
    label: 'Đã duyệt lịch bù',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  REJECTED: {
    label: 'Từ chối',
    className: 'border-rose-200 bg-rose-50 text-rose-700',
  },
};

export default function AdminClassesPage() {
  const [classes, setClasses] = useState([]);
  const [counts, setCounts] = useState({ ALL: 0, TRIAL: 0, ACTIVE: 0, COMPLETED: 0 });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState(null);

  const fetchClasses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/admin/classes', {
        params: { status: statusFilter },
      });
      setClasses(res.data?.data?.classes || []);
      if (res.data?.data?.counts) {
        setCounts(res.data.data.counts);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tải danh sách lớp học trên hệ thống.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchClasses();
  }, [fetchClasses]);

  const filteredClasses = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter((cls) => {
      return (
        cls.class_code.toLowerCase().includes(q) ||
        (cls.subject || '').toLowerCase().includes(q) ||
        (cls.grade_level || '').toLowerCase().includes(q) ||
        (cls.tutor?.full_name || '').toLowerCase().includes(q) ||
        (cls.tutor?.university || '').toLowerCase().includes(q) ||
        (cls.student?.full_name || '').toLowerCase().includes(q) ||
        (cls.ward || '').toLowerCase().includes(q)
      );
    });
  }, [classes, searchTerm]);

  const totalEstimatedTuition = useMemo(
    () => filteredClasses.reduce((sum, cls) => sum + (cls.estimated_total_tuition || 0), 0),
    [filteredClasses]
  );

  const getBadgeStatus = (cls) =>
    cls.status === 'TRIAL' && !cls.trial_confirmed ? 'TRIAL_UNCONFIRMED' : cls.status;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
              <BookOpen className="h-5 w-5" />
            </span>
            <span>Giám sát Lớp học Toàn hệ thống</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Theo dõi toàn bộ lớp học thử, lớp chính thức, lịch sử xác nhận điểm danh, học phí tạm
            tính và lịch báo vắng/học bù tại TP. Huế.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-2 text-right">
            <p className="text-[11px] font-bold uppercase tracking-wide text-indigo-600">
              Tổng học phí tạm tính (đang hiển thị)
            </p>
            <p className="font-display text-base font-extrabold text-indigo-900">
              {formatCurrencyVND(totalEstimatedTuition)}
            </p>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:flex-row md:items-center">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100/80 p-1">
          {STATUS_TABS.map((tab) => {
            const countVal = counts[tab.value] ?? 0;
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-600'
                  }`}
                >
                  {countVal}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm mã lớp, môn, gia sư, học sinh, phường..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>
      </div>

      {/* Classes Table */}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Đang tải danh sách lớp học...
          </div>
        ) : filteredClasses.length === 0 ? (
          <div className="p-14 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-bold text-slate-700">
              Không tìm thấy lớp học nào phù hợp với bộ lọc hiện tại.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Thử chuyển sang tab &ldquo;Tất cả&rdquo; hoặc xóa từ khóa tìm kiếm.
            </p>
          </div>
        ) : (
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-4 py-3.5">Mã lớp</th>
                <th className="whitespace-nowrap px-4 py-3.5">Môn học &amp; Cấp lớp</th>
                <th className="whitespace-nowrap px-4 py-3.5">Gia sư (ĐH Huế)</th>
                <th className="whitespace-nowrap px-4 py-3.5">Học sinh (TP. Huế)</th>
                <th className="whitespace-nowrap px-4 py-3.5 text-right">Học phí/buổi</th>
                <th className="whitespace-nowrap px-4 py-3.5 text-center">Buổi đã xác nhận</th>
                <th className="whitespace-nowrap px-4 py-3.5 text-right">Tổng học phí tạm tính</th>
                <th className="whitespace-nowrap px-4 py-3.5 text-center">Báo vắng / Học bù</th>
                <th className="whitespace-nowrap px-4 py-3.5 text-center">Trạng thái</th>
                <th className="whitespace-nowrap px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredClasses.map((cls) => (
                <tr key={cls.id} className="transition hover:bg-slate-50/80">
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <span className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-xs font-bold text-slate-800">
                      {cls.class_code}
                    </span>
                    <div className="mt-1 text-[11px] text-slate-400">
                      {formatDateVN(cls.created_at)}
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="font-bold text-slate-900">{cls.subject}</div>
                    <div className="mt-0.5 text-xs font-medium text-slate-500">
                      Cấp học: {cls.grade_level}
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <TutorAvatar
                        avatarUrl={cls.tutor?.avatar_url}
                        fullName={cls.tutor?.full_name}
                        sizeClass="w-8 h-8"
                        textSizeClass="text-[11px]"
                      />
                      <div className="min-w-0">
                        <div className="max-w-[170px] truncate font-bold text-slate-900">
                          {cls.tutor?.full_name}
                        </div>
                        <div className="flex max-w-[170px] items-center gap-1 truncate text-xs text-slate-500">
                          <GraduationCap className="h-3 w-3 shrink-0 text-indigo-500" />
                          <span className="truncate">{cls.tutor?.university}</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="max-w-[160px] truncate font-bold text-slate-900">
                      {cls.student?.full_name}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3 w-3 shrink-0 text-emerald-600" />
                      <span className="truncate">Phường {cls.ward}</span>
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-700">
                    {formatCurrencyVND(cls.rate_per_session)}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-center">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {cls.confirmed_sessions_count} buổi
                    </span>
                    {cls.total_attendance_count > cls.confirmed_sessions_count && (
                      <div className="mt-1 text-[11px] text-slate-400">
                        Tổng ghi nhận: {cls.total_attendance_count}
                      </div>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-extrabold text-indigo-700">
                    {formatCurrencyVND(cls.estimated_total_tuition)}
                    {cls.confirmed_sessions_count > cls.billable_confirmed_sessions && (
                      <div className="mt-0.5 text-[10px] font-medium text-amber-600">
                        (Trừ buổi học thử 0đ)
                      </div>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-center">
                    {cls.schedule_changes_count > 0 ? (
                      <div className="inline-flex flex-col items-center gap-0.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                          <CalendarClock className="h-3.5 w-3.5" />
                          {cls.schedule_changes_count} lần
                        </span>
                        {cls.pending_schedule_changes_count > 0 && (
                          <span className="text-[10px] font-semibold text-rose-600">
                            {cls.pending_schedule_changes_count} chờ duyệt
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs font-medium text-slate-400">0 lần</span>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-center">
                    <StatusBadge status={getBadgeStatus(cls)} />
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedClass(cls)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Xem chi tiết</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal: Chi tiết lịch sử điểm danh & lịch học bù của lớp */}
      {selectedClass && (
        <div
          onClick={() => setSelectedClass(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Modal Header */}
            <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-indigo-50 px-2.5 py-1 font-mono text-xs font-extrabold text-indigo-700">
                    {selectedClass.class_code}
                  </span>
                  <h2 className="font-display text-lg font-extrabold text-slate-900">
                    Lớp {selectedClass.subject} — {selectedClass.grade_level}
                  </h2>
                  <StatusBadge status={getBadgeStatus(selectedClass)} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Gia sư: <strong>{selectedClass.tutor?.full_name}</strong> ({selectedClass.tutor?.university}) • Học sinh:{' '}
                  <strong>{selectedClass.student?.full_name}</strong> (Phường {selectedClass.ward})
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to={`/classes/${selectedClass.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                >
                  <span>Mở không gian lớp</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedClass(null)}
                  className="rounded-xl p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  aria-label="Đóng"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="space-y-6 p-6">
              {/* Quick Summary Strip */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <Wallet className="h-4 w-4 text-indigo-600" />
                    <span>Học phí / buổi</span>
                  </div>
                  <p className="mt-1 text-base font-extrabold text-slate-900">
                    {formatCurrencyVND(selectedClass.rate_per_session)}
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CalendarCheck2 className="h-4 w-4 text-emerald-600" />
                    <span>Điểm danh đã xác nhận</span>
                  </div>
                  <p className="mt-1 text-base font-extrabold text-emerald-800">
                    {selectedClass.confirmed_sessions_count} buổi{' '}
                    <span className="text-xs font-semibold text-emerald-600">
                      ({selectedClass.billable_confirmed_sessions} buổi tính phí)
                    </span>
                  </p>
                </div>

                <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
                    <Sparkles className="h-4 w-4 text-indigo-600" />
                    <span>Tổng học phí tạm tính</span>
                  </div>
                  <p className="mt-1 text-base font-extrabold text-indigo-900">
                    {formatCurrencyVND(selectedClass.estimated_total_tuition)}
                  </p>
                </div>
              </div>

              {/* Section 1: Attendance Logs */}
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <CalendarCheck2 className="h-4 w-4 text-emerald-600" />
                  <span>
                    Lịch sử điểm danh buổi học ({selectedClass.attendance_logs?.length || 0} buổi)
                  </span>
                </h3>

                {!selectedClass.attendance_logs?.length ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                    Lớp học này chưa có phiếu điểm danh nào.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead className="bg-slate-50 font-bold uppercase text-slate-500">
                        <tr>
                          <th className="whitespace-nowrap px-3.5 py-2.5">Ngày học</th>
                          <th className="whitespace-nowrap px-3.5 py-2.5">Thời lượng</th>
                          <th className="px-3.5 py-2.5">Nội dung bài dạy</th>
                          <th className="whitespace-nowrap px-3.5 py-2.5 text-center">Loại buổi</th>
                          <th className="whitespace-nowrap px-3.5 py-2.5 text-right">Trạng thái</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {selectedClass.attendance_logs.map((log) => (
                          <tr key={log.id}>
                            <td className="whitespace-nowrap px-3.5 py-3 font-bold text-slate-800">
                              {formatDateVN(log.session_date)}
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-3 text-slate-600">
                              {log.duration_hours || 1.5} giờ
                            </td>
                            <td className="px-3.5 py-3 text-slate-700">
                              <p className="leading-relaxed">{log.lesson_content}</p>
                              {log.student_progress?.trim() && (
                                <p className="mt-1 text-[11px] text-slate-500">
                                  Nhận xét: {log.student_progress}
                                </p>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-3 text-center">
                              {log.is_trial ? (
                                <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                                  Học thử • Miễn phí
                                </span>
                              ) : (
                                <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                  Chính thức
                                </span>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-3 text-right">
                              <StatusBadge status={log.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Section 2: Absence & Makeup Schedule Changes */}
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <CalendarClock className="h-4 w-4 text-amber-600" />
                  <span>
                    Lịch sử báo vắng &amp; xếp lịch học bù (
                    {selectedClass.schedule_changes?.length || 0} yêu cầu)
                  </span>
                </h3>

                {!selectedClass.schedule_changes?.length ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                    Lớp học này chưa phát sinh yêu cầu báo vắng hoặc học bù nào.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedClass.schedule_changes.map((sc) => {
                      const badge = SCHEDULE_CHANGE_STATUS_STYLES[sc.status] || {
                        label: sc.status,
                        className: 'border-slate-200 bg-slate-50 text-slate-600',
                      };
                      return (
                        <div
                          key={sc.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700">
                                {sc.requester_role === 'TUTOR' ? 'Gia sư báo vắng' : 'Học sinh báo vắng'}
                              </span>
                              <span className="text-slate-500">
                                Ngày xin nghỉ: <strong className="text-slate-800">{formatDateVN(sc.original_date)}</strong>
                              </span>
                              <span className="text-slate-400">→</span>
                              <span className="text-slate-500">
                                Lịch bù:{' '}
                                <strong className="text-emerald-700">
                                  {formatDateVN(sc.makeup_date)} • {getShiftLabel(sc.makeup_shift)}
                                </strong>
                              </span>
                            </div>
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <p className="mt-2 flex items-start gap-1.5 text-slate-600">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                            <span>
                              <strong>Lý do:</strong> {sc.reason}
                            </span>
                          </p>
                          <p className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-400">
                            <Clock className="h-3 w-3" />
                            <span>Gửi lúc: {new Date(sc.created_at).toLocaleString('vi-VN')}</span>
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
