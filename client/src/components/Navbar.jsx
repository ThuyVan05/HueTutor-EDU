import React, { useEffect, useState, useCallback } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LogOut,
  Menu,
  X,
  Search,
  LayoutDashboard,
  ClipboardList,
  BookOpen,
  Calendar,
  UserCheck,
  ShieldCheck,
  Users,
  MessageSquareWarning,
  MessageCircle,
  KeyRound,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';
import StatusBadge from './StatusBadge';
import ChangePasswordModal from './ChangePasswordModal';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [changePwOpen, setChangePwOpen] = useState(false);

  const canChat = user?.role === 'STUDENT' || user?.role === 'TUTOR';
  const isAdmin = user?.role === 'ADMIN';

  const fetchUnreadMessages = useCallback(async () => {
    if (!canChat) {
      setUnreadMessages(0);
      return;
    }
    try {
      const res = await axiosClient.get('/messages/conversations');
      setUnreadMessages(res.data?.data?.total_unread || 0);
    } catch {
      // Bỏ qua nếu chưa sẵn sàng
    }
  }, [canChat]);

  useEffect(() => {
    if (!canChat) {
      setUnreadMessages(0);
      return undefined;
    }
    fetchUnreadMessages();
    const timer = setInterval(fetchUnreadMessages, 15000);
    const handleSync = () => fetchUnreadMessages();
    window.addEventListener('messages-updated', handleSync);
    return () => {
      clearInterval(timer);
      window.removeEventListener('messages-updated', handleSync);
    };
  }, [canChat, fetchUnreadMessages, location.pathname]);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navItems = [{ to: '/', label: 'Tìm Gia Sư', icon: Search }];

  if (user?.role === 'STUDENT') {
    navItems.push({ to: '/student/dashboard', label: 'Tổng quan', icon: LayoutDashboard });
    navItems.push({ to: '/student/profile', label: 'Hồ sơ Học sinh / Phụ huynh', icon: UserCheck });
    navItems.push({ to: '/student/requests', label: 'Yêu cầu tìm gia sư', icon: ClipboardList });
    navItems.push({ to: '/student/classes', label: 'Lớp học của tôi', icon: BookOpen });
  } else if (user?.role === 'TUTOR') {
    navItems.push({ to: '/tutor/dashboard', label: 'Tổng quan', icon: LayoutDashboard });
    navItems.push({ to: '/tutor/profile', label: 'Hồ sơ & Thẻ SV', icon: UserCheck });
    navItems.push({ to: '/tutor/schedule', label: 'Lịch rảnh', icon: Calendar });
    navItems.push({ to: '/tutor/requests', label: 'Tìm lớp', icon: ClipboardList });
    navItems.push({ to: '/tutor/classes', label: 'Lớp đang dạy', icon: BookOpen });
  } else if (user?.role === 'ADMIN') {
    navItems.push({ to: '/admin/dashboard', label: 'Thống kê', icon: LayoutDashboard });
    navItems.push({ to: '/admin/verifications', label: 'Duyệt thẻ SV', icon: ShieldCheck });
    navItems.push({ to: '/admin/users', label: 'Người dùng', icon: Users });
    navItems.push({ to: '/admin/classes', label: 'Lớp học', icon: BookOpen });
    navItems.push({ to: '/admin/reviews', label: 'Đánh giá', icon: MessageSquareWarning });
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
        {/* Khu vực 1: Logo (shrink-0 chống bóp méo) */}
        <Link to="/" className="flex shrink-0 items-center">
          <img
            src="/logo.png"
            alt="HueTutor EDU"
            className="h-11 w-auto object-contain md:h-12"
          />
        </Link>

        {/* Khu vực 2: Menu điều hướng theo vai trò (chỉ hiện trên màn hình lớn) */}
        <nav className="hidden min-w-0 items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[13px] font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-50 font-semibold text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Khu vực 3: Cụm tiện ích & Tài khoản */}
        <div className="flex shrink-0 items-center gap-2">
          {user ? (
            <>
              {/* Nút icon Tin nhắn lớp học (Học sinh & Gia sư) */}
              {canChat && (
                <NavLink
                  to="/messages"
                  title="Tin nhắn lớp học"
                  aria-label="Tin nhắn lớp học"
                  className={({ isActive }) =>
                    `relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                      isActive
                        ? 'border-indigo-200 bg-indigo-50 text-indigo-600'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-slate-100 hover:text-indigo-600'
                    }`
                  }
                >
                  <MessageCircle className="h-[18px] w-[18px]" />
                  {unreadMessages > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
                      {unreadMessages > 9 ? '9+' : unreadMessages}
                    </span>
                  )}
                </NavLink>
              )}

              {/* Nút Đổi mật khẩu (dành cho Quản trị viên) */}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setChangePwOpen(true)}
                  title="Đổi mật khẩu Admin"
                  aria-label="Đổi mật khẩu Admin"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
                >
                  <KeyRound className="h-[18px] w-[18px]" />
                </button>
              )}

              {/* Chuông thông báo */}
              <div className="shrink-0">
                <NotificationBell />
              </div>

              {/* Thẻ Tên & Vai trò người dùng */}
              <div className="hidden shrink-0 items-center rounded-xl border border-slate-200/90 bg-slate-50/80 px-2.5 py-1 sm:flex">
                <div className="min-w-0 text-right leading-tight">
                  <div
                    className="max-w-[150px] truncate text-xs font-bold text-slate-800"
                    title={user.full_name}
                  >
                    {user.full_name}
                  </div>
                  <div className="mt-0.5">
                    <StatusBadge status={user.role} />
                  </div>
                </div>
              </div>

              {/* Nút Đăng xuất */}
              <button
                type="button"
                onClick={handleLogout}
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 sm:flex"
                title="Đăng xuất"
                aria-label="Đăng xuất"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <div className="hidden shrink-0 items-center gap-2 sm:flex">
              <Link to="/login" className="btn-secondary shrink-0 whitespace-nowrap py-2 text-[13px]">
                Đăng nhập
              </Link>
              <Link to="/register" className="btn-primary shrink-0 whitespace-nowrap py-2 text-[13px]">
                Đăng ký ngay
              </Link>
            </div>
          )}

          {/* Nút Menu Mobile */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Mở menu điều hướng"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 shadow-lg lg:hidden">
          <div className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}

            {canChat && (
              <NavLink
                to="/messages"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span>Tin nhắn lớp học</span>
                {unreadMessages > 0 && (
                  <span className="ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1.5 text-[10px] font-bold text-white">
                    {unreadMessages > 9 ? '9+' : unreadMessages}
                  </span>
                )}
              </NavLink>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setChangePwOpen(true);
                }}
                className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-indigo-700"
              >
                <KeyRound className="h-4 w-4 shrink-0" />
                <span>Đổi mật khẩu Admin</span>
              </button>
            )}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4">
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="max-w-[200px] truncate text-sm font-bold text-slate-900">
                    {user.full_name}
                  </div>
                  <div className="mt-1">
                    <StatusBadge status={user.role} />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-danger shrink-0 py-2 text-xs"
                >
                  <LogOut className="h-4 w-4" />
                  Đăng xuất
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary w-full"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Đổi mật khẩu Quản trị viên */}
      <ChangePasswordModal open={changePwOpen} onClose={() => setChangePwOpen(false)} />
    </header>
  );
}
