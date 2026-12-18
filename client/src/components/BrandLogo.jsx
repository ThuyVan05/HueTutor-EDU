import React from 'react';

export function BrandMark({ size = 'md' }) {
  const boxClass =
    size === 'lg'
      ? 'h-12 w-12 rounded-2xl'
      : size === 'sm'
        ? 'h-9 w-9 rounded-xl'
        : 'h-10 w-10 rounded-xl';

  const svgSize = size === 'lg' ? 'h-8 w-8' : size === 'sm' ? 'h-6 w-6' : 'h-7 w-7';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-600 shadow-md shadow-indigo-200 ${boxClass}`}
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={svgSize}
        aria-hidden="true"
      >
        {/* Stylized Graduation Cap */}
        <path
          d="M20 7.5L6.5 14L20 20.5L33.5 14L20 7.5Z"
          fill="#FFFFFF"
          fillOpacity="0.96"
        />
        <path
          d="M12.5 17.4V21.3C12.5 22.8 15.8 24.4 20 24.4C24.2 24.4 27.5 22.8 27.5 21.3V17.4L20 21L12.5 17.4Z"
          fill="#DBEAFE"
          fillOpacity="0.9"
        />
        {/* Cap Tassel */}
        <path
          d="M31.2 15.2V21.5"
          stroke="#A5F3FC"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="31.2" cy="22.4" r="1.4" fill="#34D399" />

        {/* Open Book Pages */}
        <path
          d="M8.5 25.2C12.4 24.2 16.5 25.1 20 27.4C23.5 25.1 27.6 24.2 31.5 25.2V31.6C27.5 30.6 23.6 31.3 20 33.4C16.4 31.3 12.5 30.6 8.5 31.6V25.2Z"
          fill="#FFFFFF"
          fillOpacity="0.22"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M20 27.4V33.4"
          stroke="#FFFFFF"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>

      {/* Emerald Verified & Progress Badge */}
      <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-white shadow-sm">
        <svg
          viewBox="0 0 12 12"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-2.5 w-2.5"
          aria-hidden="true"
        >
          <path
            d="M2.6 6.2L4.9 8.5L9.5 3.7"
            stroke="#FFFFFF"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </div>
  );
}

export default function BrandLogo({
  size = 'md',
  showSubtitle = true,
  alwaysShowSubtitle = false,
}) {
  return (
    <div className="flex shrink-0 items-center gap-3">
      <BrandMark size={size} />
      <div className="whitespace-nowrap leading-tight">
        <div className="flex items-center gap-1.5 font-display text-base font-extrabold tracking-tight text-slate-900">
          <span>
            Hue<span className="text-indigo-600">Tutor</span>
          </span>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-700">
            EDU
          </span>
        </div>
        {showSubtitle && (
          <div
            className={`${
              alwaysShowSubtitle ? 'block' : 'hidden xl:block'
            } mt-0.5 text-[11px] font-medium text-slate-500`}
          >
            Gia sư Sinh viên Đại học Huế
          </div>
        )}
      </div>
    </div>
  );
}
