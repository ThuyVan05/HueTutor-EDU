import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  ShieldCheck,
  Sparkles,
  BookOpenCheck,
  RotateCcw,
  GraduationCap,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../api/axiosClient';
import TutorCard from '../components/TutorCard';
import StudentProfileWarningBanner from '../components/StudentProfileWarningBanner';
import { useAuth } from '../context/AuthContext';
import { SUBJECTS, GRADE_LEVELS, HUE_WARDS, DAYS_OF_WEEK, SHIFTS } from '../constants/hueData';

const initialFilters = {
  search: '',
  subject: '',
  grade_level: '',
  ward: '',
  day_of_week: '',
  shift: '',
  verified_only: false,
};

export default function HomePage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(initialFilters);
  const [tutors, setTutors] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchTutors = useCallback(async (activeFilters) => {
    setLoading(true);
    try {
      const params = {};
      if (activeFilters.search.trim()) params.search = activeFilters.search.trim();
      if (activeFilters.subject) params.subject = activeFilters.subject;
      if (activeFilters.grade_level) params.grade_level = activeFilters.grade_level;
      if (activeFilters.ward) params.ward = activeFilters.ward;
      if (activeFilters.day_of_week) params.day_of_week = activeFilters.day_of_week;
      if (activeFilters.shift) params.shift = activeFilters.shift;
      if (activeFilters.verified_only) params.verified_only = 'true';

      const res = await axiosClient.get('/tutors', { params });
      setTutors(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tải danh sách gia sư.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTutors(filters);
  }, [
    fetchTutors,
    filters.subject,
    filters.grade_level,
    filters.ward,
    filters.day_of_week,
    filters.shift,
    filters.verified_only,
  ]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchTutors(filters);
  };

  const handleReset = () => {
    setFilters(initialFilters);
    fetchTutors(initialFilters);
  };

  return (
    <div className="pb-16">
      {user?.role === 'STUDENT' && user?.isProfileComplete === false && (
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
          <StudentProfileWarningBanner />
        </div>
      )}

      {/* Light Modern EdTech Hero Banner */}
      <section className="relative overflow-hidden border-b border-indigo-100/80 bg-gradient-to-br from-blue-50 via-indigo-50/70 to-white">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-indigo-200/35 blur-3xl" />
          <div className="absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-blue-200/30 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-6 lg:px-8 lg:pb-24 lg:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-white/90 px-4 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Nền tảng Kết nối Gia sư Sinh viên Đại học Huế • Xác thực 100%</span>
              </div>

              <h1 className="mt-5 font-display text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
                Kết nối Gia sư Sinh viên{' '}
                <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  ĐH Huế
                </span>{' '}
                &amp; Quản lý Tiến độ Học tập
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
                Đồng hành cùng Học sinh Trung học phổ thông (Lớp 10, 11, 12) &amp; Phụ huynh tại
                Thành phố Huế với đội ngũ gia sư sinh viên Đại học Huế đã xác thực định danh. Trải
                nghiệm học thử 1 buổi và theo dõi kế hoạch, tiến độ học tập từng buổi.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                {user?.role === 'STUDENT' ? (
                  <Link to="/student/requests" className="btn-primary px-5 py-3">
                    <Sparkles className="h-4 w-4" />
                    Tạo yêu cầu &amp; Lộ trình học tập
                  </Link>
                ) : !user ? (
                  <>
                    <Link to="/register" className="btn-primary px-5 py-3">
                      <GraduationCap className="h-4 w-4" />
                      Đăng ký miễn phí
                    </Link>
                    <Link to="/login" className="btn-secondary px-5 py-3">
                      Trải nghiệm tài khoản Demo
                    </Link>
                  </>
                ) : null}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Học thử 1 buổi trước khi chốt lớp
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-blue-600" />
                  Phủ khắp các phường tại TP. Huế
                </span>
              </div>
            </div>

            {/* 3 Clean Value Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
              <div className="flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-sm">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900">Xác thực Thẻ Sinh viên ĐH Huế</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Đối chiếu MSSV, email .edu.vn và ảnh thẻ sinh viên bảo mật trước khi cấp huy hiệu
                    tin cậy.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-sm">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900">Quản lý Tiến độ Học tập</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    AI gợi ý nội dung trọng tâm &amp; bài tập rèn luyện trước từng buổi học, bám sát
                    học lực hiện tại và mục tiêu THPT của học sinh.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-sm">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <BookOpenCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900">
                    Điểm danh &amp; Thống kê Buổi học Minh bạch
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Phụ huynh / Học sinh xác nhận sau mỗi buổi dạy, hệ thống thống kê rõ ràng số
                    buổi thực học để hai bên tự đối soát trực tiếp.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Prominent Floating Search & Filter Bar */}
      <section className="relative z-10 mx-auto -mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
        <form
          onSubmit={handleSearchSubmit}
          className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-lg shadow-slate-900/5"
        >
          {/* Header + Quick Subject Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
              <span>Khám phá Gia sư phù hợp tại Thành phố Huế</span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Đặt lại bộ lọc
            </button>
          </div>

          {/* 5 Subject Quick Pills */}
          <div className="mb-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, subject: '' }))}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${filters.subject === ''
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700'
                }`}
            >
              Tất cả môn học
            </button>
            {SUBJECTS.map((subj) => {
              const active = filters.subject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, subject: active ? '' : subj }))}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700'
                    }`}
                >
                  {subj}
                </button>
              );
            })}
          </div>

          {/* Primary Search Controls */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                placeholder="Tên gia sư, trường ĐH Huế, chuyên ngành..."
                className="input-field pl-10"
              />
            </div>

            <div className="lg:col-span-3">
              <select
                value={filters.subject}
                onChange={(e) => setFilters((f) => ({ ...f, subject: e.target.value }))}
                className="input-field"
              >
                <option value="">Tất cả 5 nhóm môn học</option>
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={filters.ward}
                onChange={(e) => setFilters((f) => ({ ...f, ward: e.target.value }))}
                className="input-field"
              >
                <option value="">Tất cả phường Huế</option>
                {HUE_WARDS.map((w) => (
                  <option key={w} value={w}>
                    Phường {w}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-1">
              <select
                value={filters.grade_level}
                onChange={(e) => setFilters((f) => ({ ...f, grade_level: e.target.value }))}
                className="input-field px-2.5"
              >
                <option value="">Khối lớp</option>
                {GRADE_LEVELS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <button type="submit" className="btn-primary w-full">
                <Search className="h-4 w-4" />
                Tìm kiếm
              </button>
            </div>
          </div>

          {/* Secondary Schedule & Verification Row */}
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
            <select
              value={filters.day_of_week}
              onChange={(e) => setFilters((f) => ({ ...f, day_of_week: e.target.value }))}
              className="input-field w-auto min-w-[160px] py-2 text-xs"
            >
              <option value="">Mọi ngày trong tuần</option>
              {DAYS_OF_WEEK.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>

            <select
              value={filters.shift}
              onChange={(e) => setFilters((f) => ({ ...f, shift: e.target.value }))}
              className="input-field w-auto min-w-[175px] py-2 text-xs"
            >
              <option value="">Mọi khung giờ rảnh</option>
              {SHIFTS.map((sh) => (
                <option key={sh.value} value={sh.value}>
                  {sh.label} ({sh.time})
                </option>
              ))}
            </select>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50">
              <input
                type="checkbox"
                checked={filters.verified_only}
                onChange={(e) => setFilters((f) => ({ ...f, verified_only: e.target.checked }))}
                className="h-4 w-4 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Chỉ hiển thị Gia sư ĐH Huế đã xác thực</span>
            </label>
          </div>
        </form>
      </section>

      {/* Tutor Listing Grid */}
      <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-slate-900">
              Danh sách Gia sư Sinh viên Đại học Huế
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Tìm thấy <strong className="text-indigo-600">{tutors.length}</strong> gia sư phù hợp
              (sắp xếp tự động theo điểm tương thích %)
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="card h-80 animate-pulse p-6">
                <div className="flex gap-3">
                  <div className="h-12 w-12 rounded-2xl bg-slate-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-2/3 rounded bg-slate-200" />
                    <div className="h-3 w-1/2 rounded bg-slate-100" />
                  </div>
                </div>
                <div className="mt-5 h-16 rounded-xl bg-slate-100" />
                <div className="mt-5 h-10 rounded-xl bg-slate-100" />
              </div>
            ))}
          </div>
        ) : tutors.length === 0 ? (
          <div className="card p-12 text-center">
            <GraduationCap className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="mt-3 text-base font-bold text-slate-900">
              Chưa tìm thấy gia sư phù hợp với tiêu chí lọc
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Hãy thử mở rộng khu vực phường, chọn nhóm môn khác hoặc đặt lại bộ lọc.
            </p>
            <button type="button" onClick={handleReset} className="btn-primary mt-5">
              Xem tất cả gia sư
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
            {tutors.map((tutor) => (
              <TutorCard key={tutor.id} tutor={tutor} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
