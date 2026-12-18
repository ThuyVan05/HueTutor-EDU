import React from 'react';
import { ShieldCheck, Clock, ShieldAlert, ShieldOff } from 'lucide-react';

export default function VerifiedBadge({ status, compact = false }) {
  if (status === 'VERIFIED') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
        <span>{compact ? 'SV ĐH Huế – Đã xác thực' : 'Gia sư Sinh viên ĐH Huế – Đã xác thực'}</span>
      </span>
    );
  }
  if (status === 'PENDING') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
        <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
        <span>Đang chờ duyệt thẻ SV</span>
      </span>
    );
  }
  if (status === 'REJECTED') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-600" />
        <span>Cần cập nhật thẻ SV</span>
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
      <ShieldOff className="h-3.5 w-3.5 shrink-0 text-slate-400" />
      <span>Chưa xác thực thẻ SV</span>
    </span>
  );
}
