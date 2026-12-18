import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, MapPin, Star, Sparkles, Clock, ArrowRight } from 'lucide-react';
import VerifiedBadge from './VerifiedBadge';
import TutorAvatar from './TutorAvatar';
import { formatCurrencyVND, getDayLabel, getShiftLabel } from '../constants/hueData';

export default function TutorCard({ tutor }) {
  const scoreColor =
    tutor.compatibility_score >= 85
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : tutor.compatibility_score >= 70
        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
        : 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <article className="card-hover group flex h-full flex-col justify-between p-6">
      {/* Top & Middle Content */}
      <div className="flex flex-col gap-4">
        {/* Header: Avatar + Name + Compatibility */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <TutorAvatar
              avatarUrl={tutor.avatar_url}
              fullName={tutor.full_name}
              sizeClass="w-12 h-12"
            />
            <div className="min-w-0">
              <h3 className="truncate text-base font-bold text-slate-900 transition-colors group-hover:text-indigo-600">
                {tutor.full_name}
              </h3>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs font-medium text-slate-500">
                <GraduationCap className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                <span className="truncate">{tutor.university || 'Đại học Huế'}</span>
              </p>
              {tutor.major && (
                <p className="truncate text-xs text-slate-400">Ngành: {tutor.major}</p>
              )}
            </div>
          </div>

          {typeof tutor.compatibility_score === 'number' && (
            <div
              className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border px-2.5 py-1 text-xs font-bold ${scoreColor}`}
              title={(tutor.match_reasons || []).join(' • ')}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>{tutor.compatibility_score}%</span>
            </div>
          )}
        </div>

        {/* Verification Badge + Rating */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <VerifiedBadge status={tutor.verification_status} compact />
          {(() => {
            const totalReviews = Number(tutor.total_reviews ?? tutor.review_count ?? 0);
            const ratingAvg = Number(tutor.rating_avg ?? tutor.reputation_score ?? 0);
            const hasReviews = totalReviews > 0 && ratingAvg > 0;
            return hasReviews ? (
              <div className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-amber-600">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span>{ratingAvg.toFixed(1)}</span>
                <span className="font-normal text-slate-500">({totalReviews} đánh giá)</span>
              </div>
            ) : (
              <div className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-slate-400">
                <Star className="h-3.5 w-3.5 text-slate-400" />
                <span>0.0 (Chưa có đánh giá)</span>
              </div>
            );
          })()}
        </div>

        {/* Bio strictly clamped */}
        <p className="line-clamp-2 min-h-[2.75rem] text-sm leading-relaxed text-slate-600">
          {tutor.bio ||
            'Sinh viên Đại học Huế năng động, tận tâm kèm cặp theo lộ trình học tập cá nhân hóa.'}
        </p>

        {/* Subject & Grade tags */}
        <div className="flex flex-wrap gap-2">
          {(tutor.subjects || []).map((subj) => (
            <span
              key={subj}
              className="rounded-lg border border-indigo-100 bg-indigo-50/80 px-2.5 py-1 text-xs font-semibold text-indigo-700"
            >
              {subj}
            </span>
          ))}
          {(tutor.grade_levels || []).map((gl) => (
            <span
              key={gl}
              className="rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600"
            >
              {gl}
            </span>
          ))}
        </div>

        {/* Wards & Schedules */}
        <div className="space-y-2 text-xs text-slate-500">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-500" />
            <div className="flex flex-wrap gap-1.5">
              {(tutor.wards?.length ? tutor.wards : ['TP. Huế']).map((w) => (
                <span
                  key={w}
                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                >
                  P. {w}
                </span>
              ))}
            </div>
          </div>

          {tutor.availability_schedules?.length > 0 && (
            <div className="flex items-start gap-2">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-500" />
              <span className="line-clamp-1 leading-relaxed">
                {tutor.availability_schedules
                  .slice(0, 4)
                  .map((s) => `${getDayLabel(s.day_of_week)}-${getShiftLabel(s.shift)}`)
                  .join(', ')}
                {tutor.availability_schedules.length > 4
                  ? ` +${tutor.availability_schedules.length - 4} buổi`
                  : ''}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Footer: Pinned cleanly to bottom */}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="min-w-0">
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
            {formatCurrencyVND(tutor.hourly_rate)}
          </span>
          <span className="text-xs font-medium text-slate-400"> / buổi</span>
        </div>
        <Link
          to={`/tutors/${tutor.id}`}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-indigo-700"
        >
          <span>Xem &amp; Học thử</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
