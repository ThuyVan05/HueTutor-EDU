import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  ShieldCheck,
  BookOpen,
  Wallet,
  Clock,
  BarChart3,
  PieChart as PieChartIcon,
  ArrowRight,
  GraduationCap,
  Download,
  TrendingUp,
  Award,
  Star,
  CheckCircle2,
  CalendarCheck2,
  KeyRound,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient';
import TutorAvatar from '../../components/TutorAvatar';
import ChangePasswordModal from '../../components/ChangePasswordModal';
import { formatCurrencyVND } from '../../constants/hueData';

const PIE_COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'];

function SubjectBarTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="min-w-[220px] rounded-xl border border-slate-100 bg-white/95 p-3 shadow-xl backdrop-blur-sm">
      <p className="text-xs font-extrabold text-slate-900">{row.subject}</p>
      {row.included_subjects?.length > 0 && (
        <p className="mt-0.5 text-[11px] text-slate-500">
          Gồm: {row.included_subjects.join(', ')}
        </p>
      )}
      <div className="mt-2.5 space-y-1.5 border-t border-slate-100 pt-2 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
            Tổng nhu cầu
          </span>
          <span className="font-bold text-slate-900">{row.total_demand || 0} lớp/yêu cầu</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Học phí TB
          </span>
          <span className="font-bold text-emerald-700">
            {row.avg_rate ? `${formatCurrencyVND(row.avg_rate)}/buổi` : 'Chưa có dữ liệu'}
          </span>
        </div>
      </div>
    </div>
  );
}

function WardDonutTooltip({ active, payload, totalCount }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0];
  const row = item?.payload;
  if (!row) return null;
  const pct = totalCount > 0 ? ((row.count / totalCount) * 100).toFixed(1) : '0.0';

  return (
    <div className="min-w-[180px] rounded-xl border border-slate-200/90 bg-white p-3 shadow-xl">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: item.color || item.payload?.fill || '#4F46E5' }}
        />
        <p className="text-xs font-extrabold text-slate-900">Phường {row.ward}</p>
      </div>
      <div className="mt-2 flex items-center justify-between gap-4 border-t border-slate-100 pt-2 text-xs">
        <span className="text-slate-500">Số lượng</span>
        <span className="font-bold text-slate-900">
          {row.count} lớp/yêu cầu ({pct}%)
        </span>
      </div>
    </div>
  );
}

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [changePwOpen, setChangePwOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await axiosClient.get('/admin/dashboard');
        setData(res.data.data);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Không thể tải thống kê quản trị.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card h-32 animate-pulse p-6" />
          ))}
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const subjectStats = data?.subject_stats || [];
  const wardDistribution = data?.ward_distribution || [];
  const uniDistribution = data?.university_distribution || [];
  const conversionMetrics = data?.conversion_metrics || {};
  const topTutors = data?.top_tutors || [];
  const totalWardItems = wardDistribution.reduce((sum, w) => sum + (w.count || 0), 0);

  const verificationRate = conversionMetrics.tutor_verification_rate || {
    numerator: kpis.verified_tutors || 0,
    denominator: kpis.total_tutors || 0,
    percentage: kpis.total_tutors
      ? Math.round(((kpis.verified_tutors || 0) / kpis.total_tutors) * 1000) / 10
      : 0,
  };
  const officialClassRate = conversionMetrics.official_class_rate || {
    numerator: (kpis.active_classes || 0) + (kpis.completed_classes || 0),
    denominator: kpis.total_classes || 0,
    percentage: kpis.total_classes
      ? Math.round(
          (((kpis.active_classes || 0) + (kpis.completed_classes || 0)) / kpis.total_classes) * 1000
        ) / 10
      : 0,
  };
  const attendanceRate = conversionMetrics.attendance_confirmation_rate || {
    numerator: kpis.confirmed_sessions || 0,
    denominator: kpis.total_attendance_logs || 0,
    percentage: kpis.total_attendance_logs
      ? Math.round(((kpis.confirmed_sessions || 0) / kpis.total_attendance_logs) * 1000) / 10
      : 0,
  };

  const handleExportCsv = () => {
    try {
      const nowStr = new Date().toLocaleString('vi-VN');
      const totalWardCount = wardDistribution.reduce((sum, w) => sum + (w.count || 0), 0);

      const rows = [
        ['BÁO CÁO THỐNG KÊ HỆ THỐNG HUETUTOR EDU — ĐẠI HỌC HUẾ'],
        ['Thời điểm xuất báo cáo', nowStr],
        [],
        ['I. SỐ LIỆU NGƯỜI DÙNG & LỚP HỌC'],
        ['Chỉ tiêu', 'Giá trị'],
        ['Tổng số người dùng', kpis.total_users || 0],
        ['Tổng số Gia sư sinh viên ĐH Huế', kpis.total_tutors || 0],
        ['Gia sư đã xác thực 3 lớp (VERIFIED)', kpis.verified_tutors || 0],
        ['Hồ sơ thẻ sinh viên chờ duyệt (PENDING)', kpis.pending_verifications || 0],
        ['Tổng số Học sinh', kpis.total_students || 0],
        ['Tổng số lớp học trên hệ thống', kpis.total_classes || 0],
        ['Lớp đang học chính thức (ACTIVE)', kpis.active_classes || 0],
        ['Lớp đang học thử (TRIAL)', kpis.trial_classes || 0],
        ['Tổng số buổi đã xác nhận điểm danh', kpis.confirmed_sessions || 0],
        ['Tổng số phiếu điểm danh đã ghi nhận', kpis.total_attendance_logs || 0],
        [],
        ['II. THỐNG KÊ 5 NHÓM MÔN HỌC TẠI TP. HUẾ'],
        [
          'Nhóm môn học',
          'Số lớp học',
          'Số yêu cầu tìm gia sư',
          'Tổng nhu cầu',
          'Học phí trung bình (VNĐ/buổi)',
          'Ghi chú môn chi tiết',
        ],
        ...subjectStats.map((s) => [
          s.subject,
          s.classes_count || 0,
          s.requests_count || 0,
          s.total_demand || 0,
          s.avg_rate || 0,
          s.included_subjects?.length ? s.included_subjects.join('; ') : '',
        ]),
        [],
        ['III. PHÂN BỐ LỚP HỌC & NHU CẦU THEO PHƯỜNG TẠI TP. HUẾ'],
        ['Phường / Xã tại TP. Huế', 'Số lượng lớp & yêu cầu', 'Tỷ trọng (%)'],
        ...wardDistribution.map((w) => [
          w.ward,
          w.count || 0,
          totalWardCount > 0 ? `${((w.count / totalWardCount) * 100).toFixed(1)}%` : '0%',
        ]),
      ];

      const csvContent =
        '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Bao_cao_thong_ke_HueTutor.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success('Đã xuất file Bao_cao_thong_ke_HueTutor.csv thành công!');
    } catch {
      toast.error('Không thể xuất file báo cáo CSV. Vui lòng thử lại.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Bảng điều khiển Phân tích &amp; Quản trị tại TP. Huế
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Giám sát xác thực sinh viên Đại học Huế, nhu cầu 5 nhóm môn học, học phí và phân bố
            khu vực phường.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/admin/verifications" className="btn-primary">
            <ShieldCheck className="h-4 w-4" />
            Duyệt thẻ SV ({kpis.pending_verifications || 0} chờ)
          </Link>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-emerald-500 bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 shadow-sm transition-all hover:bg-emerald-50"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Xuất báo cáo (.CSV)</span>
          </button>
          <Link to="/admin/reviews" className="btn-secondary">
            Kiểm duyệt đánh giá ({kpis.reported_reviews || 0})
          </Link>
        </div>
      </div>

      {/* 4 KPI Overview Cards with Pastel Icon Containers */}
      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Tổng người dùng
            </span>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-slate-900">
            {kpis.total_users || 0}
          </p>
          <p className="mt-1.5 text-xs font-medium text-slate-500">
            {kpis.total_tutors || 0} Gia sư • {kpis.total_students || 0} Học sinh
          </p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Gia sư Đã xác thực
            </span>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-emerald-600">
            {kpis.verified_tutors || 0}
            <span className="text-base font-semibold text-slate-400">
              /{kpis.total_tutors || 0}
            </span>
          </p>
          <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-amber-600">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>{kpis.pending_verifications || 0} hồ sơ chờ duyệt</span>
          </p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Lớp học hoạt động
            </span>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <BookOpen className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-slate-900">
            {kpis.active_classes || 0}
          </p>
          <p className="mt-1.5 text-xs font-medium text-slate-500">
            +{kpis.trial_classes || 0} học thử • {kpis.confirmed_sessions || 0} buổi xác nhận
          </p>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Số buổi đã xác nhận
            </span>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CalendarCheck2 className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-emerald-700">
            {kpis.confirmed_sessions || 0}
            <span className="ml-1.5 text-base font-semibold text-slate-400">buổi</span>
          </p>
          <p className="mt-1.5 text-xs font-medium text-slate-500">
            Trên tổng {kpis.total_attendance_logs || 0} buổi đã ghi nhận toàn hệ thống
          </p>
        </div>
      </div>

      {/* 2 Modern Data Visualization Charts */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* BarChart: 5 Subject Groups Demand & Avg Tuition */}
        <div className="card p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <BarChart3 className="h-5 w-5 text-indigo-600" />
                <span>Nhu cầu 5 Nhóm Môn học &amp; Mức học phí trung bình tại Huế</span>
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Thống kê theo 5 nhóm chuẩn: Toán, Văn, Tiếng Anh, KHTN (Lý, Hóa, Sinh) và Các môn học
                khác.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-b from-[#4F46E5] to-[#818CF8]" />
                Tổng nhu cầu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-b from-[#059669] to-[#34D399]" />
                Học phí TB (nghìn đ)
              </span>
            </div>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={subjectStats}
                barGap={6}
                margin={{ top: 12, right: 12, left: -12, bottom: 8 }}
              >
                <defs>
                  <linearGradient id="demandGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4F46E5" stopOpacity={1} />
                    <stop offset="100%" stopColor="#818CF8" stopOpacity={0.9} />
                  </linearGradient>
                  <linearGradient id="tuitionGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#059669" stopOpacity={1} />
                    <stop offset="100%" stopColor="#34D399" stopOpacity={0.9} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#E2E8F0" />
                <XAxis
                  dataKey="subject"
                  interval={0}
                  axisLine={false}
                  tickLine={false}
                  dy={8}
                  tick={{ fontSize: 12, fill: '#64748B', fontWeight: 500 }}
                  tickFormatter={(val) =>
                    val === 'Khoa học tự nhiên (Lý, Hóa, Sinh)'
                      ? 'KHTN'
                      : val === 'Các môn học khác'
                        ? 'Môn khác'
                        : val
                  }
                />
                <YAxis
                  yAxisId="left"
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  unit="k"
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9', opacity: 0.7 }}
                  content={<SubjectBarTooltip />}
                />
                <Bar
                  yAxisId="left"
                  dataKey="total_demand"
                  name="Tổng nhu cầu"
                  fill="url(#demandGrad)"
                  barSize={20}
                  radius={[8, 8, 0, 0]}
                />
                <Bar
                  yAxisId="right"
                  dataKey="avg_rate_k"
                  name="Học phí TB (nghìn VNĐ)"
                  fill="url(#tuitionGrad)"
                  barSize={20}
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Donut Chart: Ward Distribution in Hue */}
        <div className="card flex flex-col justify-between p-6 lg:col-span-5">
          <div className="mb-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <PieChartIcon className="h-5 w-5 text-indigo-600" />
              <span>Phân bố lớp học theo Phường tại TP. Huế</span>
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Tỷ trọng lớp học &amp; nhu cầu tìm gia sư tại các phường trung tâm Huế.
            </p>
          </div>

          {wardDistribution.length === 0 ? (
            <div className="flex h-80 items-center justify-center text-sm text-slate-400">
              Chưa có dữ liệu phân bố theo phường.
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-between gap-4">
              {/* Donut Ring with Center Total Label */}
              <div className="relative mx-auto h-56 w-full max-w-[260px]">
                {/* Center Metric Overlay (nằm lớp z-0 phía dưới Tooltip) */}
                <div className="pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center text-center">
                  <span className="font-display text-3xl font-extrabold leading-none text-slate-900">
                    {totalWardItems}
                  </span>
                  <span className="mt-1 text-[11px] font-semibold text-slate-500">
                    Tổng lớp &amp; YC
                  </span>
                </div>

                <div className="relative z-10 h-full w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={wardDistribution}
                        dataKey="count"
                        nameKey="ward"
                        cx="50%"
                        cy="50%"
                        innerRadius={62}
                        outerRadius={88}
                        paddingAngle={5}
                        cornerRadius={8}
                        stroke="none"
                        label={false}
                      >
                        {wardDistribution.map((entry, idx) => (
                          <Cell
                            key={entry.ward}
                            fill={PIE_COLORS[idx % PIE_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        offset={20}
                        allowEscapeViewBox={{ x: true, y: true }}
                        wrapperStyle={{ zIndex: 50, pointerEvents: 'none' }}
                        content={<WardDonutTooltip totalCount={totalWardItems} />}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Clean Custom Legend */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {wardDistribution.map((entry, idx) => {
                  const color = PIE_COLORS[idx % PIE_COLORS.length];
                  const pct =
                    totalWardItems > 0 ? Math.round((entry.count / totalWardItems) * 100) : 0;
                  return (
                    <div
                      key={entry.ward}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <span className="truncate font-semibold text-slate-700">
                          {entry.ward}
                        </span>
                      </div>
                      <span className="shrink-0 whitespace-nowrap font-bold text-slate-900">
                        {entry.count}{' '}
                        <span className="font-semibold text-slate-400">({pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="card p-6 lg:col-span-7">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <GraduationCap className="h-5 w-5 text-indigo-600" />
            <span>Phân bố Gia sư theo Trường thành viên Đại học Huế</span>
          </h2>
          <div className="mt-5 space-y-4">
            {uniDistribution.map((u) => {
              const pct = kpis.total_tutors ? Math.round((u.count / kpis.total_tutors) * 100) : 0;
              return (
                <div key={u.university}>
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                    <span className="truncate">{u.university}</span>
                    <span className="shrink-0 whitespace-nowrap text-indigo-700">
                      {u.count} sinh viên ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card p-6 lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">Tác vụ quản trị nhanh</h2>
          <p className="mt-1 text-xs text-slate-500">
            Truy cập nhanh các phân hệ kiểm duyệt cốt lõi của hệ thống.
          </p>
          <div className="mt-5 space-y-3">
            <Link
              to="/admin/verifications"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-sm font-bold text-slate-800 transition-all hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <span>Kiểm duyệt Thẻ Sinh viên ĐH Huế</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-indigo-600" />
            </Link>
            <Link
              to="/admin/classes"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-sm font-bold text-slate-800 transition-all hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <span>Giám sát Lớp học &amp; Điểm danh</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-indigo-600" />
            </Link>
            <Link
              to="/admin/reviews"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-sm font-bold text-slate-800 transition-all hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <span>Kiểm soát chất lượng Đánh giá</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-indigo-600" />
            </Link>
            <Link
              to="/admin/users"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-sm font-bold text-slate-800 transition-all hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <span>Quản lý Tài khoản Người dùng</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-indigo-600" />
            </Link>
            <button
              type="button"
              onClick={() => setChangePwOpen(true)}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 text-left text-sm font-bold text-indigo-800 transition-all hover:border-indigo-300 hover:bg-indigo-50"
            >
              <span className="inline-flex items-center gap-2">
                <KeyRound className="h-4 w-4 shrink-0 text-indigo-600" />
                <span>Đổi mật khẩu Quản trị viên</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-indigo-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Khối 1: Chỉ số Hiệu quả & Chuyển đổi Nền tảng */}
      <div className="mt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <TrendingUp className="h-5 w-5 text-indigo-600" />
              <span>Chỉ số Hiệu quả &amp; Chuyển đổi Nền tảng</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Đo lường chất lượng xác thực sinh viên, hiệu quả chốt lớp chính thức và tính minh bạch
              điểm danh trên toàn hệ thống.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Card 1: Tỷ lệ Xác thực Gia sư 3 lớp */}
          <div className="card p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Tỷ lệ Xác thực Gia sư 3 lớp
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-3xl font-extrabold text-emerald-600">
                    {verificationRate.percentage}%
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    ({verificationRate.numerator}/{verificationRate.denominator} gia sư)
                  </span>
                </div>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, verificationRate.percentage))}%` }}
              />
            </div>
            <p className="mt-2.5 text-xs text-slate-500">
              Gia sư hoàn tất Email .edu.vn, MSSV và duyệt Thẻ sinh viên ĐH Huế.
            </p>
          </div>

          {/* Card 2: Tỷ lệ Chốt Mở lớp Chính thức */}
          <div className="card p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Tỷ lệ Chốt Mở lớp Chính thức
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-3xl font-extrabold text-indigo-600">
                    {officialClassRate.percentage}%
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    ({officialClassRate.numerator}/{officialClassRate.denominator} lớp)
                  </span>
                </div>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <CheckCircle2 className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-indigo-400 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, officialClassRate.percentage))}%` }}
              />
            </div>
            <p className="mt-2.5 text-xs text-slate-500">
              Tỷ lệ lớp chuyển đổi thành công sang Đang học chính thức hoặc Hoàn thành.
            </p>
          </div>

          {/* Card 3: Tỷ lệ Điểm danh được Xác nhận */}
          <div className="card p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Tỷ lệ Điểm danh được Xác nhận
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-3xl font-extrabold text-blue-600">
                    {attendanceRate.percentage}%
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    ({attendanceRate.numerator}/{attendanceRate.denominator} buổi)
                  </span>
                </div>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <CalendarCheck2 className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, attendanceRate.percentage))}%` }}
              />
            </div>
            <p className="mt-2.5 text-xs text-slate-500">
              Tỷ lệ phiếu điểm danh buổi dạy đã được Học sinh kiểm tra và xác nhận.
            </p>
          </div>
        </div>
      </div>

      {/* Khối 2: Bảng Thống kê Gia sư Tiêu biểu & Chất lượng Giảng dạy (Top 5) */}
      <div className="card mt-6 p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Award className="h-5 w-5 text-amber-500" />
              <span>Thống kê Gia sư Tiêu biểu &amp; Chất lượng Giảng dạy (Top 5)</span>
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Xếp hạng các gia sư sinh viên Đại học Huế đã xác thực 3 lớp có điểm đánh giá cao nhất
              và số buổi dạy được xác nhận nhiều nhất.
            </p>
          </div>
          <Link
            to="/admin/verifications"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 hover:underline"
          >
            <span>Xem toàn bộ hồ sơ gia sư</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          {topTutors.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">
              Chưa có dữ liệu gia sư đã xác thực để xếp hạng.
            </div>
          ) : (
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3.5 text-center">Hạng</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Gia sư &amp; Trường ĐH Huế</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Môn giảng dạy</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-center">Số lớp phụ trách</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-center">
                    Số buổi đã xác nhận
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">Điểm đánh giá TB</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {topTutors.map((tutor) => {
                  const rankBadgeStyle =
                    tutor.rank === 1
                      ? 'border-amber-300 bg-amber-50 text-amber-700'
                      : tutor.rank === 2
                        ? 'border-slate-300 bg-slate-100 text-slate-700'
                        : tutor.rank === 3
                          ? 'border-orange-300 bg-orange-50 text-orange-700'
                          : 'border-slate-200 bg-white text-slate-600';

                  return (
                    <tr key={tutor.tutor_id} className="transition hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-4 py-3.5 text-center">
                        <span
                          className={`inline-flex h-7 min-w-[44px] items-center justify-center rounded-full border px-2 text-xs font-extrabold ${rankBadgeStyle}`}
                        >
                          #{tutor.rank}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <TutorAvatar
                            avatarUrl={tutor.avatar_url}
                            fullName={tutor.full_name}
                            sizeClass="w-10 h-10"
                            textSizeClass="text-xs"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900">{tutor.full_name}</p>
                            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
                              <GraduationCap className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                              <span className="truncate">
                                {tutor.university}
                                {tutor.major ? ` • ${tutor.major}` : ''}
                              </span>
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex max-w-[260px] flex-wrap gap-1.5">
                          {(tutor.subjects || []).map((subj) => (
                            <span
                              key={subj}
                              className="inline-flex rounded-lg border border-indigo-100 bg-indigo-50/70 px-2 py-0.5 text-[11px] font-semibold text-indigo-700"
                            >
                              {subj === 'Khoa học tự nhiên (Lý, Hóa, Sinh)' ? 'KHTN' : subj}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-center">
                        <span className="inline-flex items-center justify-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800">
                          {tutor.classes_count} lớp
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-center">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {tutor.confirmed_sessions_count} buổi
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        {(() => {
                          const totalReviews = Number(tutor.total_reviews ?? tutor.review_count ?? 0);
                          const ratingAvg = Number(tutor.rating_avg ?? tutor.avg_rating ?? 0);
                          const hasReviews = totalReviews > 0 && ratingAvg > 0;
                          return hasReviews ? (
                            <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-1">
                              <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                              <span className="text-sm font-extrabold text-amber-800">
                                {ratingAvg.toFixed(1)}
                              </span>
                              <span className="text-[11px] font-medium text-amber-700/80">
                                ({totalReviews} đánh giá)
                              </span>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1 text-slate-400">
                              <Star className="h-4 w-4 text-slate-400" />
                              <span className="text-xs font-semibold text-slate-500">
                                0.0 (Chưa có đánh giá)
                              </span>
                            </div>
                          );
                        })()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Hộp thoại Đổi mật khẩu Quản trị viên */}
      <ChangePasswordModal open={changePwOpen} onClose={() => setChangePwOpen(false)} />
    </div>
  );
}
