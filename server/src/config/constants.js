const HUE_UNIVERSITIES = [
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

const HUE_WARDS = [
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

const PRIMARY_SUBJECTS = [
  'Toán',
  'Văn',
  'Tiếng Anh',
  'Khoa học tự nhiên (Lý, Hóa, Sinh)',
];

const OTHER_SUBJECTS_LABEL = 'Các môn học khác';

const SUBJECTS = [...PRIMARY_SUBJECTS, OTHER_SUBJECTS_LABEL];

const GRADE_LEVELS = ['THCS', 'THPT'];

const STUDENT_GRADES = [
  'Lớp 6',
  'Lớp 7',
  'Lớp 8',
  'Lớp 9',
  'Lớp 10',
  'Lớp 11',
  'Lớp 12',
];

const SHIFT_TYPES = [
  'MORNING_1',
  'MORNING_2',
  'AFTERNOON_1',
  'AFTERNOON_2',
  'EVENING_1',
  'EVENING_2',
];

const SHIFT_ORDER = {
  MORNING_1: 1,
  MORNING_2: 2,
  AFTERNOON_1: 3,
  AFTERNOON_2: 4,
  EVENING_1: 5,
  EVENING_2: 6,
};

const SHIFT_LABELS = {
  MORNING_1: 'Sáng Ca 1 (07:00 - 09:00)',
  MORNING_2: 'Sáng Ca 2 (09:30 - 11:30)',
  AFTERNOON_1: 'Chiều Ca 1 (13:30 - 15:30)',
  AFTERNOON_2: 'Chiều Ca 2 (15:30 - 17:30)',
  EVENING_1: 'Tối Ca 1 (18:00 - 19:30)',
  EVENING_2: 'Tối Ca 2 (19:30 - 21:00)',
};

module.exports = {
  HUE_UNIVERSITIES,
  HUE_WARDS,
  PRIMARY_SUBJECTS,
  OTHER_SUBJECTS_LABEL,
  SUBJECTS,
  GRADE_LEVELS,
  STUDENT_GRADES,
  SHIFT_TYPES,
  SHIFT_ORDER,
  SHIFT_LABELS,
};
