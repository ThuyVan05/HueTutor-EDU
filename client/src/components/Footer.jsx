import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck, Sparkles } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="flex flex-col gap-2.5">
            <Link to="/" className="flex items-center">
              <img
                src="/logo.png"
                alt="HueTutor EDU"
                className="h-11 w-auto object-contain md:h-12"
              />
            </Link>
            <p className="text-xs text-slate-500">
              Nền tảng EdTech xác thực thẻ sinh viên &amp; quản lý tiến độ học tập cá nhân hóa tại
              Thành phố Huế.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <MapPin className="h-4 w-4 text-blue-600" />
              Thành phố Huế
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Xác thực thẻ SV ĐH Huế
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Lộ trình cá nhân hóa
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
