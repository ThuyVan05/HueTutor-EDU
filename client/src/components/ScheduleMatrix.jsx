import React from 'react';
import { Check, Lock } from 'lucide-react';
import { DAYS_OF_WEEK, SHIFTS } from '../constants/hueData';

export default function ScheduleMatrix({
  schedules = [],
  availableSchedules = null,
  onChange,
  readOnly = false,
}) {
  const isPickFromAvailableMode = Array.isArray(availableSchedules);

  const isSelected = (day, shift) =>
    schedules.some((s) => Number(s.day_of_week) === day && s.shift === shift);

  const isAvailable = (day, shift) =>
    !isPickFromAvailableMode ||
    availableSchedules.some((s) => Number(s.day_of_week) === day && s.shift === shift);

  const toggleSlot = (day, shift) => {
    if (readOnly || !onChange) return;
    if (!isAvailable(day, shift)) return;

    if (isSelected(day, shift)) {
      onChange(schedules.filter((s) => !(Number(s.day_of_week) === day && s.shift === shift)));
    } else {
      onChange([...schedules, { day_of_week: day, shift }]);
    }
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-[560px] border-collapse text-center text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/90">
            <th className="w-44 border-r border-slate-200 px-3.5 py-2.5 text-left font-bold text-slate-700">
              Khung giờ (6 ca)
            </th>
            {DAYS_OF_WEEK.map((d) => (
              <th
                key={d.value}
                className="border-r border-slate-200 px-2.5 py-3 font-bold text-slate-700 last:border-r-0"
              >
                <div className="text-xs">{d.short}</div>
                <div className="mt-0.5 whitespace-nowrap text-[10px] font-medium text-slate-400">
                  {d.label}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {SHIFTS.map((shift, idx) => (
            <tr
              key={shift.value}
              className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}
            >
              <td className="border-r border-slate-200 px-3.5 py-2 text-left">
                <div className="whitespace-nowrap font-bold text-slate-800">{shift.label}</div>
                <div className="whitespace-nowrap text-[11px] text-slate-400">{shift.time}</div>
              </td>
              {DAYS_OF_WEEK.map((d) => {
                const active = isSelected(d.value, shift.value);
                const available = isAvailable(d.value, shift.value);
                const slotDisabled = readOnly || (isPickFromAvailableMode && !available);

                let buttonStyle = '';
                let slotContent = '—';

                if (isPickFromAvailableMode) {
                  if (!available) {
                    buttonStyle =
                      'border-slate-100 bg-slate-100/80 text-slate-300 cursor-not-allowed';
                    slotContent = (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium">
                        <Lock className="h-3 w-3" />
                        Bận
                      </span>
                    );
                  } else if (active) {
                    buttonStyle =
                      'border-indigo-600 bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-200 hover:bg-indigo-700';
                    slotContent = (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold">
                        <Check className="h-3.5 w-3.5" />
                        Chọn
                      </span>
                    );
                  } else {
                    buttonStyle = readOnly
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-700 cursor-default'
                      : 'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer';
                    slotContent = <span className="text-[11px] font-semibold">Rảnh</span>;
                  }
                } else {
                  buttonStyle = active
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                    : readOnly
                      ? 'border-slate-100 bg-slate-50 text-slate-300'
                      : 'border-slate-200 bg-white text-slate-400 hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-600';
                  if (readOnly) {
                    buttonStyle += ' cursor-default';
                  } else {
                    buttonStyle += ' cursor-pointer';
                  }
                  slotContent = active ? <Check className="h-4 w-4" /> : '—';
                }

                return (
                  <td
                    key={`${d.value}-${shift.value}`}
                    className="border-r border-slate-200 p-2 last:border-r-0"
                  >
                    <button
                      type="button"
                      disabled={slotDisabled}
                      onClick={() => toggleSlot(d.value, shift.value)}
                      className={`mx-auto flex h-9 w-full items-center justify-center rounded-xl border text-xs font-semibold transition-all ${buttonStyle}`}
                      title={
                        isPickFromAvailableMode && !available
                          ? `${d.label} - ${shift.label} (${shift.time}): Gia sư bận`
                          : `${d.label} - ${shift.label} (${shift.time})`
                      }
                    >
                      {slotContent}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
