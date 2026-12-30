import React from 'react';

const STATUS_STYLES = {
  // ClassStatus
  TRIAL_UNCONFIRMED: {
    label: 'Chờ xác nhận học thử (1 buổi)',
    cls: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  TRIAL: { label: 'Học thử', cls: 'bg-amber-50 text-amber-800 border-amber-300' },
  ACTIVE: { label: 'Đang học chính thức', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  COMPLETED: { label: 'Đã hoàn thành', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  CANCELLED: { label: 'Đã hủy', cls: 'bg-rose-50 text-rose-700 border-rose-200' },

  // RequestStatus
  OPEN: { label: 'Đang tìm gia sư', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  MATCHED: { label: 'Đã kết nối lớp', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  CLOSED: { label: 'Đã đóng', cls: 'bg-slate-100 text-slate-600 border-slate-200' },

  // MilestoneStatus
  PENDING: { label: 'Chưa học', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  IN_PROGRESS: { label: 'Đang triển khai', cls: 'bg-blue-50 text-blue-700 border-blue-200' },

  // AttendanceStatus
  PENDING_CONFIRM: { label: 'Chờ xác nhận', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  CONFIRMED: { label: 'Đã xác nhận', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  DISPUTED: { label: 'Cần đối soát', cls: 'bg-rose-50 text-rose-700 border-rose-200' },

  // ScheduleChangeStatus & ApplicationStatus
  PENDING_APPROVAL: { label: 'Chờ duyệt', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  APPROVED: { label: 'Đã duyệt', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  ACCEPTED: { label: 'Đã duyệt', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  REJECTED: { label: 'Từ chối', cls: 'bg-rose-50 text-rose-700 border-rose-200' },

  // Roles
  ADMIN: { label: 'Quản trị viên', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  TUTOR: { label: 'Gia sư SV', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  STUDENT: { label: 'Học sinh / Phụ huynh', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
};

export default function StatusBadge({ status, customLabel }) {
  const cfg = STATUS_STYLES[status] || {
    label: status || 'Không xác định',
    cls: 'bg-slate-100 text-slate-600 border-slate-200',
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.cls}`}
    >
      {customLabel || cfg.label}
    </span>
  );
}
