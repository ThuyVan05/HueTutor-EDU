import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { UserPlus, GraduationCap, Users, ShieldCheck, AlertCircle, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { HUE_UNIVERSITIES, HUE_WARDS, STUDENT_GRADES } from '../constants/hueData';

export default function RegisterPage() {
  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('STUDENT');
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    ward: 'Thuận Hóa',
    address: '',
    student_grade: 'Lớp 10',
    university: HUE_UNIVERSITIES[0],
    major: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleError, setGoogleError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGoogleError('');
    setSubmitting(true);
    try {
      const user = await register({ ...form, role });
      if (user.role === 'TUTOR') {
        toast.success(
          'Đăng ký thành công! Vui lòng hoàn tất thông tin chuyên ngành và tải ảnh Thẻ sinh viên để hoàn tất xác thực 3 lớp.'
        );
        navigate('/tutor/profile');
      } else {
        toast.success(
          'Đăng ký thành công! Vui lòng hoàn tất hồ sơ học sinh để bắt đầu tìm kiếm gia sư.'
        );
        navigate('/student/profile');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Đăng ký thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleRegister = async (credentialResponse) => {
    setGoogleError('');
    if (!credentialResponse?.credential) {
      toast.error('Không nhận được mã xác thực từ Google.');
      return;
    }
    setSubmitting(true);
    try {
      const { user, is_new_user, message } = await loginWithGoogle(
        credentialResponse.credential,
        role
      );
      if (user.role === 'ADMIN') {
        toast.success(message || 'Đăng nhập thành công!');
        navigate('/admin/dashboard');
      } else if (user.role === 'TUTOR') {
        if (is_new_user) {
          toast.success(
            'Đăng ký thành công! Vui lòng hoàn tất thông tin chuyên ngành và tải ảnh Thẻ sinh viên để hoàn tất xác thực 3 lớp.'
          );
          navigate('/tutor/profile');
        } else if (user.tutor_profile?.verification_status === 'UNVERIFIED') {
          toast.success(
            'Vui lòng hoàn tất thông tin chuyên ngành và tải ảnh Thẻ sinh viên để hoàn tất xác thực 3 lớp.'
          );
          navigate('/tutor/profile');
        } else {
          toast.success(message || 'Đăng nhập nhanh với Google thành công!');
          navigate('/tutor/dashboard');
        }
      } else if (is_new_user) {
        toast.success(
          'Đăng ký thành công! Vui lòng hoàn tất hồ sơ học sinh để bắt đầu tìm kiếm gia sư.'
        );
        navigate('/student/profile');
      } else if (user.isProfileComplete === false) {
        toast.success(
          'Chào mừng bạn! Hãy hoàn tất thông tin hồ sơ để bắt đầu tìm kiếm gia sư phù hợp.'
        );
        navigate('/student/profile');
      } else {
        toast.success(message || 'Đăng nhập nhanh với Google thành công!');
        navigate('/student/dashboard');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Đăng ký nhanh bằng Google thất bại.';
      setGoogleError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card p-8">
        <div className="flex flex-col items-center text-center">
          <Link to="/" className="flex items-center justify-center">
            <img
              src="/logo.png"
              alt="HueTutor EDU"
              className="mx-auto h-10 w-auto object-contain md:h-11"
            />
          </Link>
          <img
            src="/huetutor-mascot.png"
            alt="Linh vật HueTutor EDU"
            className="mx-auto my-1 h-40 w-auto object-contain drop-shadow-sm"
          />
          <h1 className="mt-1 font-display text-2xl font-extrabold text-slate-900">
            Đăng ký tài khoản mới
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Chọn vai trò phù hợp để tham gia nền tảng Gia sư Sinh viên Đại học Huế
          </p>
        </div>

        {/* Role Selector */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setRole('STUDENT');
              setGoogleError('');
            }}
            className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-5 text-center transition-all ${
              role === 'STUDENT'
                ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900 shadow-sm'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <Users className="h-5 w-5" />
            </div>
            <div className="text-sm font-bold">Tôi là Học sinh / Phụ huynh</div>
            <div className="text-xs text-slate-500">
              Học sinh THPT (Lớp 10, 11, 12) &amp; Phụ huynh tại Huế dùng chung tài khoản
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setRole('TUTOR');
              setGoogleError('');
            }}
            className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-5 text-center transition-all ${
              role === 'TUTOR'
                ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900 shadow-sm'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="text-sm font-bold">Tôi là Gia sư sinh viên</div>
            <div className="text-xs text-slate-500">
              Xác thực thẻ SV ĐH Huế &amp; Nhận lớp dạy kèm
            </div>
          </button>
        </div>

        {/* Google OAuth Quick Register Section */}
        <div
          className={`mt-6 rounded-2xl border p-5 ${
            role === 'TUTOR'
              ? 'border-emerald-200 bg-emerald-50/50'
              : 'border-slate-200 bg-slate-50/70'
          }`}
        >
          <div className="flex flex-col items-center text-center">
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
              {role === 'TUTOR' && <ShieldCheck className="h-4 w-4 text-emerald-600" />}
              <span>
                {role === 'TUTOR'
                  ? 'Đăng ký nhanh với Google (.edu.vn)'
                  : 'Đăng ký nhanh với Google'}
              </span>
            </div>

            {role === 'TUTOR' ? (
              <p className="mt-1 text-xs font-semibold text-emerald-800">
                Yêu cầu sử dụng Email sinh viên (.edu.vn) — VD: @hce.edu.vn, @hueuni.edu.vn,
                @dhsphue.edu.vn
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                Học sinh / Phụ huynh có thể sử dụng tài khoản @gmail.com hoặc email .edu.vn đều được
                chấp nhận.
              </p>
            )}

            <div className="mt-3.5 flex justify-center">
              <GoogleLogin
                key={role}
                onSuccess={handleGoogleRegister}
                onError={() => toast.error('Không thể kết nối cửa sổ đăng ký Google.')}
                text="signup_with"
                shape="pill"
                theme="outline"
                size="large"
                locale="vi"
              />
            </div>

            {googleError && (
              <div className="mt-3.5 flex w-full items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-left text-xs font-medium text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{googleError}</span>
              </div>
            )}
          </div>
        </div>

        {/* Divider */}
        <div className="relative my-6 flex items-center justify-center">
          <div className="w-full border-t border-slate-200" />
          <span className="absolute bg-white px-3 text-xs font-medium text-slate-400">
            hoặc đăng ký bằng Email &amp; Mật khẩu
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Họ và tên *
              </label>
              <input
                type="text"
                value={form.full_name}
                onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                placeholder="Nguyễn Văn A"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Số điện thoại
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="0935xxxxxx"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email *</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder={role === 'TUTOR' ? 'mssv@hueuni.edu.vn' : 'email@example.com'}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Mật khẩu (≥ 6 ký tự) *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="••••••"
                  className="input-field pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          {role === 'STUDENT' ? (
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-slate-50 p-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Phường tại TP. Huế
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
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Khối lớp hiện tại
                </label>
                <select
                  value={form.student_grade}
                  onChange={(e) => setForm((f) => ({ ...f, student_grade: e.target.value }))}
                  className="input-field"
                >
                  {STUDENT_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Địa chỉ chi tiết tại Huế
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder="Số nhà, đường..."
                  className="input-field"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Trường thành viên Đại học Huế
                </label>
                <select
                  value={form.university}
                  onChange={(e) => setForm((f) => ({ ...f, university: e.target.value }))}
                  className="input-field"
                >
                  {HUE_UNIVERSITIES.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Chuyên ngành
                </label>
                <input
                  type="text"
                  value={form.major}
                  onChange={(e) => setForm((f) => ({ ...f, major: e.target.value }))}
                  placeholder="Ví dụ: Sư phạm Toán, Ngôn ngữ Anh..."
                  className="input-field"
                />
              </div>
              <p className="text-xs leading-relaxed text-indigo-800 sm:col-span-2">
                Sau khi đăng ký, bạn sẽ được chuyển đến trang cập nhật MSSV, email .edu.vn và tải
                ảnh thẻ sinh viên để nhận huy hiệu xác thực.
              </p>
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Đang khởi tạo tài khoản...' : 'Hoàn tất đăng ký'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-bold text-indigo-600 hover:underline">
            Đăng nhập ngay
          </Link>
        </p>
      </div>
    </div>
  );
}
