import React, { useEffect, useState, useCallback } from 'react';
import {
  ShieldCheck,
  XCircle,
  Eye,
  FileImage,
  GraduationCap,
  Mail,
  Hash,
  Maximize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  CheckCircle2,
  BadgeCheck,
  AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient';
import VerifiedBadge from '../../components/VerifiedBadge';

const QUICK_REJECT_REASONS = [
  'Ảnh thẻ sinh viên bị mờ, không rõ MSSV',
  'Thẻ sinh viên đã hết hạn sử dụng',
  'Chuyên ngành trên thẻ chưa khớp với môn đăng ký',
];

function isEduEmailVerified(tutor) {
  const email = (tutor?.student_email || tutor?.user?.email || '').trim().toLowerCase();
  return Boolean(email.endsWith('.edu.vn') || tutor?.is_google_linked);
}

export default function AdminVerificationPage() {
  const [tutors, setTutors] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const [selectedTutor, setSelectedTutor] = useState(null);
  const [cardBlobUrl, setCardBlobUrl] = useState(null);
  const [cardLoading, setCardLoading] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [deciding, setDeciding] = useState(false);

  const fetchTutors = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/admin/verifications', {
        params: { status: statusFilter },
      });
      setTutors(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tải danh sách hồ sơ xác thực.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchTutors();
  }, [fetchTutors]);

  useEffect(() => {
    return () => {
      if (cardBlobUrl) URL.revokeObjectURL(cardBlobUrl);
    };
  }, [cardBlobUrl]);

  useEffect(() => {
    if (!zoomOpen && !rejectModalOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setZoomOpen(false);
        setRejectModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [zoomOpen, rejectModalOpen]);

  const openLightbox = () => {
    if (!cardBlobUrl) return;
    setZoomScale(1);
    setZoomOpen(true);
  };

  const handleInspectTutor = async (tutor) => {
    setSelectedTutor(tutor);
    setRejectReason(tutor.reject_reason || '');
    setCardBlobUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });

    if (!tutor.has_student_card) return;

    setCardLoading(true);
    try {
      const res = await axiosClient.get(`/admin/tutors/${tutor.id}/student-card`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      setCardBlobUrl(url);
    } catch {
      toast.error('Không thể tải ảnh thẻ sinh viên từ thư mục bảo mật.');
    } finally {
      setCardLoading(false);
    }
  };

  const handleDecision = async (decision) => {
    if (!selectedTutor) return;
    if (decision === 'REJECTED' && !rejectReason.trim()) {
      toast.error('Vui lòng nhập lý do từ chối xác thực thẻ sinh viên.');
      return;
    }

    setDeciding(true);
    try {
      const res = await axiosClient.patch(`/admin/verifications/${selectedTutor.id}`, {
        decision,
        reject_reason: decision === 'REJECTED' ? rejectReason.trim() : null,
      });
      toast.success(res.data.message);
      setRejectModalOpen(false);
      setSelectedTutor((prev) =>
        prev
          ? {
            ...prev,
            verification_status: decision,
            reject_reason: decision === 'REJECTED' ? rejectReason.trim() : null,
          }
          : null
      );
      fetchTutors();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi xử lý kiểm duyệt.');
    } finally {
      setDeciding(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Kiểm duyệt Xác thực Thẻ Sinh viên Đại học Huế
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Đối chiếu ảnh thẻ sinh viên qua đường dẫn bảo mật với Họ tên, MSSV và Email .edu.vn.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {[
            { value: 'ALL', label: 'Tất cả' },
            { value: 'PENDING', label: 'Chờ duyệt' },
            { value: 'VERIFIED', label: 'Đã duyệt' },
            { value: 'REJECTED', label: 'Từ chối' },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${statusFilter === tab.value
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left List */}
        <div className="space-y-3 lg:col-span-5">
          {loading ? (
            <div className="card h-64 animate-pulse p-6" />
          ) : tutors.length === 0 ? (
            <div className="card p-10 text-center text-sm text-slate-500">
              Không có hồ sơ gia sư nào ở trạng thái này.
            </div>
          ) : (
            tutors.map((t) => (
              <div
                key={t.id}
                onClick={() => handleInspectTutor(t)}
                className={`card cursor-pointer p-5 transition-all ${selectedTutor?.id === t.id
                    ? 'border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-100'
                    : 'hover:border-indigo-300 hover:shadow-md'
                  }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-slate-900">
                      {t.user?.full_name}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {t.university || 'Đại học Huế'}
                    </p>
                    <p className="mt-1 font-mono text-xs font-semibold text-indigo-700">
                      MSSV: {t.student_code || 'Chưa nhập'}
                    </p>
                  </div>
                  <VerifiedBadge status={t.verification_status} compact />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span className="truncate">{t.student_email || t.user?.email}</span>
                    {isEduEmailVerified(t) && (
                      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        <BadgeCheck className="h-3 w-3 text-emerald-600" />
                        Email .edu.vn đã xác thực
                      </span>
                    )}
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-bold text-indigo-600">
                    <Eye className="h-3.5 w-3.5" />
                    Đối chiếu
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Right Inspection Panel */}
        <div className="lg:col-span-7">
          {!selectedTutor ? (
            <div className="card flex h-96 flex-col items-center justify-center p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
                <ShieldCheck className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                Chọn một hồ sơ sinh viên bên trái để kiểm duyệt
              </h3>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">
                Hệ thống sẽ tải ảnh thẻ sinh viên trực tiếp từ thư mục bảo mật{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold">
                  server/uploads/private_cards/
                </code>{' '}
                bằng quyền Quản trị viên.
              </p>
            </div>
          ) : (
            <div className="card sticky top-24 space-y-5 p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-extrabold text-slate-900">
                    {selectedTutor.user?.full_name}
                  </h2>
                  <p className="text-xs text-slate-500">Tài khoản: {selectedTutor.user?.email}</p>
                </div>
                <VerifiedBadge status={selectedTutor.verification_status} />
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-4 text-xs sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <Hash className="h-4 w-4 shrink-0 text-indigo-600" />
                  <span>
                    Mã số SV:{' '}
                    <strong className="font-mono text-sm text-indigo-900">
                      {selectedTutor.student_code || 'Chưa cung cấp'}
                    </strong>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                  <Mail className="h-4 w-4 shrink-0 text-indigo-600" />
                  <span className="break-all">
                    Email .edu.vn:{' '}
                    <strong>{selectedTutor.student_email || selectedTutor.user?.email || 'Chưa cung cấp'}</strong>
                  </span>
                  {isEduEmailVerified(selectedTutor) && (
                    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Email .edu.vn đã xác thực
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 sm:col-span-2">
                  <GraduationCap className="h-4 w-4 shrink-0 text-indigo-600" />
                  <span>
                    Trường &amp; Ngành:{' '}
                    <strong>
                      {selectedTutor.university || 'ĐH Huế'} — {selectedTutor.major || 'Chưa nhập'}
                    </strong>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-2.5 sm:col-span-2">
                  <span className="text-[11px] font-bold text-slate-500">Đối chiếu 3 lớp:</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      isEduEmailVerified(selectedTutor)
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-200/70 text-slate-500'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Lớp 1: Email .edu.vn
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      selectedTutor.student_code && selectedTutor.university && selectedTutor.major
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Lớp 2: MSSV &amp; Ngành
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      selectedTutor.has_student_card
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'bg-slate-200/70 text-slate-500'
                    }`}
                  >
                    <ShieldCheck className="h-3 w-3" />
                    Lớp 3: {selectedTutor.has_student_card ? 'Đã tải ảnh Thẻ SV' : 'Chưa có ảnh Thẻ SV'}
                  </span>
                </div>
              </div>

              {/* Protected Student Card Viewer */}
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Ảnh minh chứng Thẻ sinh viên (Route bảo mật Admin)
                </p>
                <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                  {cardLoading ? (
                    <div className="flex h-64 items-center justify-center text-sm text-slate-500">
                      Đang tải ảnh thẻ sinh viên bảo mật...
                    </div>
                  ) : cardBlobUrl ? (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={openLightbox}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openLightbox();
                        }
                      }}
                      title="Bấm vào ảnh để phóng to đối chiếu"
                      className="group relative cursor-zoom-in"
                    >
                      <img
                        src={cardBlobUrl}
                        alt="Minh chứng thẻ sinh viên"
                        className="max-h-80 w-full bg-white object-contain p-3 transition duration-200 group-hover:scale-[1.01]"
                      />
                      <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-white shadow-md backdrop-blur transition group-hover:bg-indigo-600">
                        <Maximize2 className="h-3.5 w-3.5" />
                        Bấm vào ảnh để phóng to
                      </span>
                    </div>
                  ) : (
                    <div className="flex h-56 flex-col items-center justify-center text-slate-400">
                      <FileImage className="h-10 w-10" />
                      <p className="mt-2 text-xs">Sinh viên chưa tải lên ảnh thẻ</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Decision Controls */}
              <div className="space-y-4 border-t border-slate-100 pt-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Lý do từ chối nhanh (bấm chọn nhanh hoặc nhập chi tiết bên dưới)
                  </label>
                  <div className="mb-2.5 flex flex-wrap gap-2">
                    {QUICK_REJECT_REASONS.map((preset) => {
                      const isSelected = rejectReason.trim() === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setRejectReason(preset)}
                          className={`rounded-xl border px-3 py-1.5 text-left text-xs font-semibold transition ${
                            isSelected
                              ? 'border-rose-400 bg-rose-50 text-rose-700 shadow-sm'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-rose-300 hover:bg-rose-50/60 hover:text-rose-700'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                  <textarea
                    rows={2}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Chọn nhanh lý do phía trên hoặc nhập lý do từ chối cụ thể gửi tới gia sư..."
                    className="input-field"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={deciding}
                    onClick={() => handleDecision('VERIFIED')}
                    className="btn-success py-3"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Duyệt xác thực (VERIFIED)
                  </button>
                  <button
                    type="button"
                    disabled={deciding}
                    onClick={() => setRejectModalOpen(true)}
                    className="btn-danger py-3"
                  >
                    <XCircle className="h-4 w-4" />
                    Từ chối hồ sơ
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Lightbox Modal: Phóng to ảnh thẻ sinh viên đối chiếu chi tiết */}
      {zoomOpen && cardBlobUrl && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Lightbox Header with Quick Cross-Check Info */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Phóng to đối chiếu Thẻ sinh viên — {selectedTutor?.user?.full_name}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                  <span className="font-mono font-bold text-indigo-700">
                    MSSV: {selectedTutor?.student_code || 'Chưa nhập'}
                  </span>
                  <span>•</span>
                  <span>
                    Email:{' '}
                    <strong className="text-slate-800">
                      {selectedTutor?.student_email || selectedTutor?.user?.email}
                    </strong>
                  </span>
                  {isEduEmailVerified(selectedTutor) && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      <BadgeCheck className="h-3 w-3 text-emerald-600" />
                      Email .edu.vn đã xác thực
                    </span>
                  )}
                  <span>•</span>
                  <span>
                    {selectedTutor?.university || 'ĐH Huế'} ({selectedTutor?.major || 'Chưa nhập ngành'})
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoomScale((s) => Math.max(0.75, Number((s - 0.25).toFixed(2))))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  title="Thu nhỏ"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="min-w-[46px] text-center text-xs font-bold text-slate-700">
                  {Math.round(zoomScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomScale((s) => Math.min(2.5, Number((s + 0.25).toFixed(2))))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  title="Phóng to thêm"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomScale(1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  title="Đặt lại 100%"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomOpen(false)}
                  className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                  aria-label="Đóng phóng to"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Lightbox Zoomable Image Area */}
            <div className="flex-1 overflow-auto bg-slate-900/5 p-6">
              <div className="flex min-h-[380px] items-center justify-center">
                <img
                  src={cardBlobUrl}
                  alt="Ảnh thẻ sinh viên phóng to"
                  style={{ transform: `scale(${zoomScale})`, transformOrigin: 'center center' }}
                  className="max-h-[72vh] max-w-full rounded-xl bg-white object-contain shadow-lg transition-transform duration-150"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Xác nhận Từ chối hồ sơ kèm chọn nhanh lý do phổ biến */}
      {rejectModalOpen && selectedTutor && (
        <div
          onClick={() => setRejectModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-extrabold text-slate-900">
                    Từ chối xác thực thẻ sinh viên
                  </h3>
                  <p className="text-xs text-slate-500">
                    Hồ sơ: <strong>{selectedTutor.user?.full_name}</strong> ({selectedTutor.student_code || 'Chưa có MSSV'})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <p className="mb-2 text-xs font-bold text-slate-700">
                  Chọn nhanh lý do từ chối phổ biến:
                </p>
                <div className="flex flex-col gap-2">
                  {QUICK_REJECT_REASONS.map((preset) => {
                    const isSelected = rejectReason.trim() === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setRejectReason(preset)}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                          isSelected
                            ? 'border-rose-500 bg-rose-50 text-rose-800 ring-1 ring-rose-200'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-rose-300 hover:bg-rose-50/50'
                        }`}
                      >
                        <span>{preset}</span>
                        {isSelected && <CheckCircle2 className="h-4 w-4 shrink-0 text-rose-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Nội dung lý do gửi thông báo cho Gia sư *
                </label>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Nhập chi tiết lý do để gia sư nắm rõ và bổ sung lại ảnh thẻ sinh viên..."
                  className="input-field"
                />
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Hệ thống sẽ cập nhật trạng thái hồ sơ sang Từ chối và tự động gửi thông báo kèm lý
                  do này tới tài khoản gia sư.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(false)}
                  className="btn-secondary"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  disabled={deciding || !rejectReason.trim()}
                  onClick={() => handleDecision('REJECTED')}
                  className="btn-danger disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <XCircle className="h-4 w-4" />
                  <span>{deciding ? 'Đang gửi...' : 'Xác nhận Từ chối & Gửi thông báo'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
