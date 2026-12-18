export const HUE_UNIVERSITIES = [
  'ĐH Sư phạm - ĐH Huế',
  'ĐH Ngoại ngữ - ĐH Huế',
  'ĐH Kinh tế - ĐH Huế',
  'ĐH Khoa học - ĐH Huế',
  'ĐH Y - Dược - ĐH Huế',
  'ĐH Nông Lâm - ĐH Huế',
  'ĐH Luật - ĐH Huế',
  'ĐH Nghệ thuật - ĐH Huế',
  'Khoa Kỹ thuật và Công nghệ - ĐH Huế',
];

export const HUE_WARDS = [
  'Thuận Hóa',
  'Phú Xuân',
  'An Cựu',
  'Vỹ Dạ',
  'Thủy Xuân',
  'Xuân Phú',
  'Phú Nhuận',
  'Trường An',
  'Phước Vĩnh',
  'Kim Long',
  'Hương Sơ',
  'An Đông',
];

export const PRIMARY_SUBJECTS = [
  'Toán',
  'Văn',
  'Tiếng Anh',
  'Khoa học tự nhiên (Lý, Hóa, Sinh)',
];

export const OTHER_SUBJECTS_LABEL = 'Các môn học khác';

export const SUBJECTS = [...PRIMARY_SUBJECTS, OTHER_SUBJECTS_LABEL];

export const OTHER_SUBJECT_SUGGESTIONS = [
  'Tin học',
  'Lịch sử',
  'Địa lý',
  'Giáo dục công dân',
];

export const GRADE_LEVELS = ['THCS', 'THPT'];

export const STUDENT_GRADES = [
  'Lớp 6',
  'Lớp 7',
  'Lớp 8',
  'Lớp 9',
  'Lớp 10',
  'Lớp 11',
  'Lớp 12',
];

export const DAYS_OF_WEEK = [
  { value: 2, short: 'T2', label: 'Thứ 2' },
  { value: 3, short: 'T3', label: 'Thứ 3' },
  { value: 4, short: 'T4', label: 'Thứ 4' },
  { value: 5, short: 'T5', label: 'Thứ 5' },
  { value: 6, short: 'T6', label: 'Thứ 6' },
  { value: 7, short: 'T7', label: 'Thứ 7' },
  { value: 8, short: 'CN', label: 'Chủ nhật' },
];

export const SHIFTS = [
  { value: 'MORNING_1', label: 'Sáng Ca 1', time: '07:00 - 09:00', period: 'Sáng' },
  { value: 'MORNING_2', label: 'Sáng Ca 2', time: '09:30 - 11:30', period: 'Sáng' },
  { value: 'AFTERNOON_1', label: 'Chiều Ca 1', time: '13:30 - 15:30', period: 'Chiều' },
  { value: 'AFTERNOON_2', label: 'Chiều Ca 2', time: '15:30 - 17:30', period: 'Chiều' },
  { value: 'EVENING_1', label: 'Tối Ca 1', time: '18:00 - 19:30', period: 'Tối' },
  { value: 'EVENING_2', label: 'Tối Ca 2', time: '19:30 - 21:00', period: 'Tối' },
];

export const SHIFT_SORT_ORDER = {
  MORNING_1: 1,
  MORNING_2: 2,
  AFTERNOON_1: 3,
  AFTERNOON_2: 4,
  EVENING_1: 5,
  EVENING_2: 6,
};

export function formatCurrencyVND(amount) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

export function formatDateVN(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function getDayLabel(day) {
  return DAYS_OF_WEEK.find((d) => d.value === Number(day))?.short || `T${day}`;
}

export function getShiftLabel(shift) {
  return SHIFTS.find((s) => s.value === shift)?.label || shift;
}

export function getShiftTime(shift) {
  return SHIFTS.find((s) => s.value === shift)?.time || '';
}

export function resolveAssetUrl(url) {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  const origin = apiBase.replace(/\/api\/?$/, '');
  const normalizedPath = url.startsWith('/') ? url : `/${url}`;
  return `${origin}${normalizedPath}`;
}

