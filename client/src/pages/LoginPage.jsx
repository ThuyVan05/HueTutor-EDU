import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, KeyRound, Mail, Sparkles, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  {
    label: 'Quản trị viên (Admin)',
    email: 'admin@huetutor.edu.vn',
    pass: 'Admin@123',
    badge: 'ADMIN',
    cls: 'bg-rose-50 text-rose-700',
  },
  {
    label: 'Học sinh lớp 12 (Thuận Hóa - Lớp ACTIVE)',
    email: 'hocsinh1@gmail.com',
    pass: '123456',
    badge: 'HỌC SINH',
    cls: 'bg-blue-50 text-blue-700',
  },
  {
    label: 'Học sinh lớp 11 (Vỹ Dạ - Lớp TRIAL)',
    email: 'hocsinh3@gmail.com',
    pass: '123456',
    badge: 'HỌC SINH',
    cls: 'bg-blue-50 text-blue-700',
  },
  {
    label: 'Gia sư ĐH Sư phạm (VERIFIED)',
    email: 'minhanh.sp@hueuni.edu.vn',
    pass: '123456',
    badge: 'TUTOR',
    cls: 'bg-emerald-50 text-emerald-700',
  },
  {
    label: 'Gia sư ĐH Khoa học (PENDING)',
    email: 'duykhang.kt@hueuni.edu.vn',
    pass: '123456',
    badge: 'TUTOR',
    cls: 'bg-amber-50 text-amber-700',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const redirectAfterAuth = (authUser, defaultToast = '') => {
    if (authUser.role === 'ADMIN') {
      if (defaultToast) toast.success(defaultToast);
      navigate('/admin/dashboard');
    } else if (authUser.role === 'TUTOR') {
      if (authUser.tutor_profile?.verification_status === 'UNVERIFIED') {
        toast.success(
          'Vui lòng hoàn tất thông tin chuyên ngành và tải ảnh Thẻ sinh viên để hoàn tất xác thực 3 lớp.'
        );
        navigate('/tutor/profile');
      } else {
        if (defaultToast) toast.success(defaultToast);
        navigate('/tutor/dashboard');
      }
    } else if (authUser.isProfileComplete === false) {
      toast.success(
        'Chào mừng bạn! Hãy hoàn tất thông tin hồ sơ để bắt đầu tìm kiếm gia sư phù hợp.'
      );
      navigate('/student/profile');
    } else {
      if (defaultToast) toast.success(defaultToast);
      navigate('/student/dashboard');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const loggedUser = await login(email, password);
      redirectAfterAuth(loggedUser, `Chào mừng ${loggedUser.full_name} quay trở lại!`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Đăng nhập thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (acc) => {
    setEmail(acc.email);
    setPassword(acc.pass);
    setSubmitting(true);
    try {
      const loggedUser = await login(acc.email, acc.pass);
      redirectAfterAuth(loggedUser, `Đã đăng nhập nhanh: ${loggedUser.full_name}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể đăng nhập tài khoản Demo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[82vh] max-w-5xl items-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Login Form */}
        <div className="card p-8 lg:col-span-7">
          <div className="flex flex-col items-center gap-1.5 text-center">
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
            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-900">
                Đăng nhập hệ thống
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Chào mừng bạn quay trở lại nền tảng kết nối Gia sư Sinh viên Đại học Huế
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nhapemail@example.com"
                  className="input-field pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Mật khẩu</label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu..."
                  className="input-field pl-10 pr-10"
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

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              <LogIn className="h-4 w-4" />
              {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Chưa có tài khoản?{' '}
            <Link to="/register" className="font-bold text-indigo-600 hover:underline">
              Đăng ký Học sinh / Gia sư SV ĐH Huế
            </Link>
          </p>
        </div>

        {/* Quick Demo Panel */}
        <div className="card bg-gradient-to-br from-blue-50/80 via-indigo-50/50 to-white p-6 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-bold text-indigo-900">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <span>Tài khoản Demo nhanh</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Nhấn chọn một tài khoản để trải nghiệm ngay 3 phân hệ Học sinh, Gia sư sinh viên và Quản
            trị viên.
          </p>

          <div className="mt-5 space-y-2.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo(acc)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 text-left transition-all hover:border-indigo-400 hover:shadow-sm"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-slate-800">{acc.label}</div>
                  <div className="truncate font-mono text-[11px] text-slate-500">{acc.email}</div>
                </div>
                <span
                  className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-0.5 text-[10px] font-extrabold ${acc.cls}`}
                >
                  {acc.badge}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
