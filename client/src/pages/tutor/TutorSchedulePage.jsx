import React, { useEffect, useState } from 'react';
import { Calendar, Save, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient';
import ScheduleMatrix from '../../components/ScheduleMatrix';

export default function TutorSchedulePage() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await axiosClient.get('/tutors/me/profile');
        const list = (res.data.data?.availability_schedules || []).map((s) => ({
          day_of_week: s.day_of_week,
          shift: s.shift,
        }));
        setSchedules(list);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Không thể tải lịch rảnh.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const applyPreset = (preset) => {
    if (preset === 'EVEN_EVENINGS') {
      setSchedules([
        { day_of_week: 2, shift: 'EVENING_1' },
        { day_of_week: 4, shift: 'EVENING_1' },
        { day_of_week: 6, shift: 'EVENING_1' },
      ]);
    } else if (preset === 'ODD_EVENINGS') {
      setSchedules([
        { day_of_week: 3, shift: 'EVENING_1' },
        { day_of_week: 5, shift: 'EVENING_1' },
        { day_of_week: 7, shift: 'EVENING_1' },
      ]);
    } else if (preset === 'WEEKEND') {
      setSchedules([
        { day_of_week: 7, shift: 'MORNING_1' },
        { day_of_week: 7, shift: 'MORNING_2' },
        { day_of_week: 7, shift: 'AFTERNOON_1' },
        { day_of_week: 8, shift: 'MORNING_1' },
        { day_of_week: 8, shift: 'MORNING_2' },
        { day_of_week: 8, shift: 'AFTERNOON_1' },
      ]);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await axiosClient.put('/tutors/me/schedules', { schedules });
      toast.success(res.data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể lưu lịch rảnh.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 font-display text-2xl font-extrabold text-slate-900">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Calendar className="h-5 w-5" />
            </div>
            <span>Ma trận Lịch rảnh trong tuần (6 khung giờ × 7 ngày)</span>
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Nhấn vào từng ô để đánh dấu các khung giờ chi tiết (Sáng Ca 1–2, Chiều Ca 1–2, Tối Ca
            1–2) từ Thứ 2 đến Chủ nhật mà bạn có thể đi dạy kèm tại TP. Huế.
          </p>
        </div>
        <span className="whitespace-nowrap rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-bold text-indigo-700">
          Đã chọn: {schedules.length} / 42 ca
        </span>
      </div>

      <div className="mt-6 card p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Chọn nhanh:</span>
            <button
              type="button"
              onClick={() => applyPreset('EVEN_EVENINGS')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              Tối T2-T4-T6
            </button>
            <button
              type="button"
              onClick={() => applyPreset('ODD_EVENINGS')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              Tối T3-T5-T7
            </button>
            <button
              type="button"
              onClick={() => applyPreset('WEEKEND')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              Cuối tuần (T7-CN)
            </button>
          </div>
          <button
            type="button"
            onClick={() => setSchedules([])}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Xóa hết
          </button>
        </div>

        {loading ? (
          <div className="h-52 animate-pulse rounded-xl bg-slate-100" />
        ) : (
          <ScheduleMatrix schedules={schedules} onChange={setSchedules} />
        )}

        <div className="mt-6 flex justify-end">
          <button type="button" disabled={saving} onClick={handleSave} className="btn-primary px-6">
            <Save className="h-4 w-4" />
            {saving ? 'Đang lưu lịch rảnh...' : 'Lưu ma trận lịch rảnh'}
          </button>
        </div>
      </div>
    </div>
  );
}
