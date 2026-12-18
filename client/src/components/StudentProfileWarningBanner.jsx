import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function StudentProfileWarningBanner({ className = '' }) {
  const { user } = useAuth();

  if (!user || user.role !== 'STUDENT' || user.isProfileComplete !== false) {
    return null;
  }

  return (
    <div
      className={`rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-sm ${className}`}
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-amber-950">
              Hồ sơ học sinh của bạn chưa hoàn thiện
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-amber-900">
              Vui lòng cập nhật đầy đủ số điện thoại, cấp lớp, phường/xã và địa chỉ nhà cụ thể tại
              TP. Huế trước khi đặt lịch học thử hoặc đăng yêu cầu tìm gia sư.
            </p>
          </div>
        </div>
        <Link
          to="/student/profile"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700"
        >
          <span>Cập nhật hồ sơ ngay</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
