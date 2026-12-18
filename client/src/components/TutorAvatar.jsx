import React, { useState, useEffect } from 'react';
import { resolveAssetUrl } from '../constants/hueData';

export default function TutorAvatar({
  avatarUrl,
  fullName = 'Gia sư',
  sizeClass = 'w-12 h-12',
  textSizeClass = 'text-sm',
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  const resolvedUrl = resolveAssetUrl(avatarUrl);
  const initials = (fullName || 'GS')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  if (resolvedUrl && !imgError) {
    return (
      <img
        src={resolvedUrl}
        alt={`Ảnh đại diện ${fullName}`}
        onError={() => setImgError(true)}
        className={`${sizeClass} shrink-0 rounded-full border border-slate-200 bg-slate-100 object-cover shadow-sm`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} ${textSizeClass} flex shrink-0 items-center justify-center rounded-full border border-indigo-200 bg-gradient-to-br from-blue-600 to-indigo-600 font-extrabold text-white shadow-sm`}
    >
      {initials || 'GS'}
    </div>
  );
}
