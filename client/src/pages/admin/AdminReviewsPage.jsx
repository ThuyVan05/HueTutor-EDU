import React, { useEffect, useState, useCallback } from 'react';
import { MessageSquareWarning, EyeOff, Eye, Star, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient';
import { formatDateVN } from '../../constants/hueData';

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/admin/reviews', { params: { filter } });
      setReviews(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tải danh sách đánh giá.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleToggleVisibility = async (rev) => {
    try {
      const res = await axiosClient.patch(`/admin/reviews/${rev.id}/visibility`, {
        is_hidden: !rev.is_hidden,
      });
      toast.success(res.data.message);
      fetchReviews();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi cập nhật trạng thái đánh giá.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 font-display text-2xl font-extrabold text-slate-900">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <MessageSquareWarning className="h-5 w-5" />
            </div>
            <span>Kiểm soát chất lượng Đánh giá</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Xem xét các đánh giá bị báo cáo vi phạm và ẩn/khôi phục hiển thị (tự động tính lại điểm
            uy tín).
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {[
            { value: 'ALL', label: 'Tất cả' },
            { value: 'REPORTED', label: 'Bị báo cáo' },
            { value: 'HIDDEN', label: 'Đang ẩn' },
          ].map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setFilter(t.value)}
              className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                filter === t.value
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-6 card h-48 animate-pulse p-6" />
      ) : reviews.length === 0 ? (
        <div className="mt-6 card p-12 text-center text-sm text-slate-500">
          Không có đánh giá nào trong mục này.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className={`card p-6 ${rev.is_hidden ? 'border-rose-200 bg-rose-50/30 opacity-90' : ''}`}
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-bold text-slate-900">
                      {rev.reviewer?.full_name} → {rev.reviewee?.full_name}
                    </span>
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      Lớp {rev.class?.subject} ({rev.class?.grade_level})
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        rev.review_type === 'FINAL'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {rev.review_type === 'FINAL'
                        ? 'Tổng kết khóa học'
                        : rev.period_label || 'Đánh giá định kỳ'}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {rev.rating}/5
                    </span>
                    {rev.is_hidden && (
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                        ĐÃ ẨN VI PHẠM
                      </span>
                    )}
                  </div>

                  <p className="text-sm leading-relaxed text-slate-700">"{rev.comment}"</p>

                  {rev.report_reason && (
                    <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>Lý do báo cáo: {rev.report_reason}</span>
                    </div>
                  )}

                  <p className="text-xs text-slate-400">
                    Gửi lúc: {formatDateVN(rev.created_at)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleVisibility(rev)}
                  className={
                    rev.is_hidden
                      ? 'btn-success shrink-0 py-2 text-xs'
                      : 'btn-danger shrink-0 py-2 text-xs'
                  }
                >
                  {rev.is_hidden ? (
                    <>
                      <Eye className="h-4 w-4" /> Khôi phục hiển thị
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-4 w-4" /> Ẩn đánh giá vi phạm
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
