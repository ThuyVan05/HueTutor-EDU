const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const { generateHueStudentCardSvg } = require('../src/utils/studentCardSvg');

const prisma = new PrismaClient();

function createSampleStudentCard(
  filename,
  { fullName, dob, className, faculty, studentCode, university, major, cohort, avatarStyle }
) {
  const dir = path.join(__dirname, '..', 'uploads', 'private_cards');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const svg = generateHueStudentCardSvg({
    fullName,
    dob: dob || '15/05/2004',
    className: className || 'K46',
    faculty: faculty || major,
    major,
    cohort: cohort || '2022-2026',
    studentCode,
    university,
    avatarStyle,
  });

  fs.writeFileSync(path.join(dir, filename), svg, 'utf8');
  return filename;
}

function createSampleTutorAvatar(
  filename,
  { gender = 'female', bgFrom = '#dbeafe', bgTo = '#e0e7ff', shirt = '#4f46e5', hair = '#1f2937', glasses = false, hairStyle = 'long' }
) {
  const dir = path.join(__dirname, '..', 'uploads', 'avatars');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const backHair =
    gender === 'female'
      ? hairStyle === 'bob'
        ? `<path d="M52 108 C50 64, 80 42, 128 42 C176 42, 206 64, 204 108 C206 146, 198 178, 184 190 L72 190 C58 178, 50 146, 52 108 Z" fill="${hair}"/>`
        : hairStyle === 'ponytail'
          ? `<circle cx="176" cy="96" r="30" fill="${hair}"/><path d="M62 108 C62 62, 86 42, 128 42 C170 42, 194 62, 194 108 C194 134, 188 154, 178 164 L78 164 C68 154, 62 134, 62 108 Z" fill="${hair}"/>`
          : `<path d="M54 110 C52 60, 82 38, 128 38 C174 38, 204 60, 202 110 C205 162, 200 206, 188 228 L68 228 C56 206, 51 162, 54 110 Z" fill="${hair}"/>`
      : `<path d="M64 112 C64 62, 88 42, 128 42 C168 42, 192 62, 192 112 C192 126, 186 136, 180 142 L76 142 C70 136, 64 126, 64 112 Z" fill="${hair}"/>`;

  const frontHair =
    gender === 'female'
      ? `<path d="M68 104 C74 66, 100 50, 128 50 C158 50, 182 66, 188 104 C174 86, 156 78, 134 76 C112 78, 86 88, 68 104 Z" fill="${hair}"/>`
      : hairStyle === 'swept'
        ? `<path d="M68 106 C72 64, 98 46, 132 48 C164 50, 186 68, 188 104 C172 86, 148 76, 114 82 C94 86, 80 94, 68 106 Z" fill="${hair}"/>`
        : `<path d="M70 102 C74 64, 96 48, 128 48 C160 48, 182 64, 186 102 C172 82, 152 74, 128 74 C104 74, 84 82, 70 102 Z" fill="${hair}"/>`;

  const collar =
    gender === 'female'
      ? `<path d="M98 188 L128 214 L158 188" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<polygon points="104,186 128,214 114,218 96,196" fill="#ffffff"/><polygon points="152,186 128,214 142,218 160,196" fill="#ffffff"/>`;

  const glassesSvg = glasses
    ? `<g stroke="#334155" stroke-width="3.2" fill="rgba(255,255,255,0.22)">
         <rect x="86" y="114" width="34" height="22" rx="8"/>
         <rect x="136" y="114" width="34" height="22" rx="8"/>
         <line x1="120" y1="124" x2="136" y2="124"/>
       </g>`
    : '';

  const blushSvg =
    gender === 'female'
      ? `<ellipse cx="94" cy="142" rx="9" ry="5" fill="#fda4af" opacity="0.45"/>
         <ellipse cx="162" cy="142" rx="9" ry="5" fill="#fda4af" opacity="0.45"/>`
      : '';

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bgFrom}"/>
      <stop offset="100%" stop-color="${bgTo}"/>
    </linearGradient>
  </defs>
  <rect width="256" height="256" fill="url(#bg)"/>
  <circle cx="212" cy="48" r="44" fill="#ffffff" opacity="0.3"/>
  <circle cx="44" cy="214" r="36" fill="#ffffff" opacity="0.25"/>

  ${backHair}

  <path d="M36 256 C40 206, 76 184, 128 184 C180 184, 216 206, 220 256 Z" fill="${shirt}"/>
  ${collar}

  <rect x="112" y="160" width="32" height="32" rx="14" fill="#f1c29b"/>
  <path d="M112 170 Q128 182 144 170 L144 162 L112 162 Z" fill="#e2ae85" opacity="0.5"/>

  <circle cx="74" cy="128" r="11" fill="#f1c29b"/>
  <circle cx="182" cy="128" r="11" fill="#f1c29b"/>

  <ellipse cx="128" cy="122" rx="54" ry="60" fill="#fbd3b0"/>

  <path d="M92 108 Q103 102 114 107" fill="none" stroke="${hair}" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M142 107 Q153 102 164 108" fill="none" stroke="${hair}" stroke-width="3.2" stroke-linecap="round"/>
  <circle cx="104" cy="124" r="5" fill="#1e293b"/>
  <circle cx="152" cy="124" r="5" fill="#1e293b"/>
  <circle cx="106" cy="122" r="1.8" fill="#ffffff"/>
  <circle cx="154" cy="122" r="1.8" fill="#ffffff"/>

  <path d="M128 128 L125 138 L131 139" fill="none" stroke="#d99f76" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M113 151 Q128 164 143 151" fill="none" stroke="#b45309" stroke-width="3.4" stroke-linecap="round"/>
  ${blushSvg}
  ${glassesSvg}
  ${frontHair}
</svg>`;

  fs.writeFileSync(path.join(dir, filename), svg, 'utf8');
  return `/uploads/avatars/${filename}`;
}

const KHTN = 'Khoa học tự nhiên (Lý, Hóa, Sinh)';

async function main() {
  console.log('Bắt đầu khởi tạo dữ liệu mẫu chuẩn 5 nhóm môn học cho Hệ thống Gia sư Đại học Huế...');

  await prisma.classMessage.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.review.deleteMany();
  await prisma.scheduleChange.deleteMany();
  await prisma.attendanceLog.deleteMany();
  await prisma.learningMilestone.deleteMany();
  await prisma.learningPath.deleteMany();
  await prisma.class.deleteMany();
  await prisma.requestApplication.deleteMany();
  await prisma.tutoringRequest.deleteMany();
  await prisma.availabilitySchedule.deleteMany();
  await prisma.tutorProfile.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.user.deleteMany();

  const adminPassword = await bcrypt.hash('HueTutor@2026', 10);
  const defaultPassword = await bcrypt.hash('123456', 10);

  // 1. Tạo 1 Quản trị viên (ADMIN)
  const admin = await prisma.user.create({
    data: {
      email: 'admin@huetutor.edu.vn',
      password_hash: adminPassword,
      full_name: 'Nguyễn Quản Trị',
      phone: '0905000001',
      role: 'ADMIN',
      is_active: true,
    },
  });

  // 2. Tạo 8 Gia sư sinh viên Đại học Huế (6 VERIFIED, 2 PENDING) với 4 nhóm môn chính + các môn khác (Tin học, Lịch sử, Địa lý)
  const tutorsSeedData = [
    {
      email: 'minhanh.sp@hueuni.edu.vn',
      full_name: 'Trần Nguyễn Minh Anh',
      phone: '0935111201',
      student_code: '22S1020015',
      avatarStyle: { gender: 'female', bgFrom: '#e0e7ff', bgTo: '#dbeafe', shirt: '#4f46e5', hair: '#1e293b', glasses: false, hairStyle: 'long' },
      student_email: '22s1020015@dhsphue.edu.vn',
      university: 'ĐH Sư phạm - ĐH Huế',
      major: 'Sư phạm Toán học',
      subjects: ['Toán', KHTN],
      grade_levels: ['THCS', 'THPT'],
      wards: ['Thuận Hóa', 'Phú Xuân', 'An Cựu'],
      hourly_rate: 160000,
      bio: 'Sinh viên năm 3 khoa Toán - ĐH Sư phạm Huế, GPA 3.72/4.0. Có 2 năm kinh nghiệm luyện thi vào lớp 10 trường Quốc Học Huế và ôn thi tốt nghiệp THPT môn Toán.',
      verification_status: 'VERIFIED',
      reputation_score: 4.9,
      cohort: '2022-2026',
      dob: '14/03/2004',
      class_name: 'SP Toán 2A',
      faculty: 'Toán học',
      schedules: [
        { day_of_week: 2, shift: 'EVENING_1' },
        { day_of_week: 2, shift: 'EVENING_2' },
        { day_of_week: 4, shift: 'EVENING_1' },
        { day_of_week: 6, shift: 'EVENING_1' },
        { day_of_week: 7, shift: 'AFTERNOON_1' },
        { day_of_week: 7, shift: 'AFTERNOON_2' },
        { day_of_week: 8, shift: 'MORNING_1' },
        { day_of_week: 8, shift: 'MORNING_2' },
      ],
    },
    {
      email: 'quocbao.nn@hueuni.edu.vn',
      full_name: 'Lê Hoàng Quốc Bảo',
      phone: '0935111202',
      student_code: '21F7510142',
      avatarStyle: { gender: 'male', bgFrom: '#dbeafe', bgTo: '#cffafe', shirt: '#1d4ed8', hair: '#0f172a', glasses: true, hairStyle: 'short' },
      student_email: '21f7510142@hucfl.edu.vn',
      university: 'ĐH Ngoại ngữ - ĐH Huế',
      major: 'Sư phạm Tiếng Anh',
      subjects: ['Tiếng Anh'],
      grade_levels: ['THCS', 'THPT'],
      wards: ['An Cựu', 'Vỹ Dạ', 'Thủy Xuân'],
      hourly_rate: 170000,
      bio: 'Sinh viên năm 4 chuyên ngành Sư phạm Tiếng Anh, IELTS 7.5 (Speaking 7.5). Chuyên giảng dạy ngữ pháp nền tảng, giao tiếp và luyện đề thi THPT Quốc gia.',
      verification_status: 'VERIFIED',
      reputation_score: 5.0,
      cohort: '2021-2025',
      dob: '22/08/2003',
      class_name: 'ANH K18B',
      faculty: 'Tiếng Anh',
      schedules: [
        { day_of_week: 3, shift: 'EVENING_1' },
        { day_of_week: 3, shift: 'EVENING_2' },
        { day_of_week: 5, shift: 'EVENING_1' },
        { day_of_week: 5, shift: 'EVENING_2' },
        { day_of_week: 7, shift: 'MORNING_2' },
        { day_of_week: 7, shift: 'EVENING_1' },
        { day_of_week: 8, shift: 'AFTERNOON_1' },
      ],
    },
    {
      email: 'thao.kh@hueuni.edu.vn',
      full_name: 'Phạm Thị Phương Thảo',
      phone: '0935111203',
      student_code: '22T1020319',
      avatarStyle: { gender: 'female', bgFrom: '#d1fae5', bgTo: '#e0f2fe', shirt: '#059669', hair: '#27272a', glasses: true, hairStyle: 'bob' },
      student_email: '22t1020319@husc.edu.vn',
      university: 'ĐH Khoa học - ĐH Huế',
      major: 'Hóa học ứng dụng',
      subjects: [KHTN, 'Toán'],
      grade_levels: ['THCS', 'THPT'],
      wards: ['Vỹ Dạ', 'Thuận Hóa', 'Phú Xuân'],
      hourly_rate: 150000,
      bio: 'Sinh viên giỏi Trường ĐH Khoa học Huế, từng đạt giải Nhì HSG Hóa tỉnh Thừa Thiên Huế. Dạy dễ hiểu, bám sát chương trình GDPT 2018 môn Khoa học tự nhiên (Lý, Hóa, Sinh).',
      verification_status: 'VERIFIED',
      reputation_score: 4.8,
      cohort: '2022-2026',
      dob: '09/11/2004',
      class_name: 'HÓA K46A',
      faculty: 'Hóa học',
      schedules: [
        { day_of_week: 2, shift: 'AFTERNOON_2' },
        { day_of_week: 3, shift: 'EVENING_1' },
        { day_of_week: 5, shift: 'AFTERNOON_1' },
        { day_of_week: 6, shift: 'EVENING_1' },
        { day_of_week: 6, shift: 'EVENING_2' },
        { day_of_week: 8, shift: 'MORNING_1' },
      ],
    },
    {
      email: 'hoangnam.kt@hueuni.edu.vn',
      full_name: 'Nguyễn Văn Hoàng Nam',
      phone: '0935111204',
      student_code: '22K4080088',
      avatarStyle: { gender: 'male', bgFrom: '#e0f2fe', bgTo: '#e0e7ff', shirt: '#0284c7', hair: '#1e293b', glasses: false, hairStyle: 'swept' },
      student_email: '22k4080088@hce.edu.vn',
      university: 'ĐH Kinh tế - ĐH Huế',
      major: 'Hệ thống thông tin quản lý',
      subjects: ['Toán', 'Tin học'],
      grade_levels: ['THCS', 'THPT'],
      wards: ['Thuận Hóa', 'An Cựu', 'Thủy Xuân'],
      hourly_rate: 145000,
      bio: 'Sinh viên năm 3 ĐH Kinh tế Huế, điểm thi đại học khối A1 đạt 27.15 và giải Ba HSG Tin học. Chuyên dạy Toán tư duy và Tin học lập trình Python/C++ cho học sinh THCS & THPT.',
      verification_status: 'VERIFIED',
      reputation_score: 4.7,
      cohort: '2022-2026',
      dob: '18/05/2004',
      class_name: 'K56 HTTT QUẢN LÝ',
      faculty: 'Hệ thống thông tin kinh tế',
      schedules: [
        { day_of_week: 2, shift: 'EVENING_2' },
        { day_of_week: 4, shift: 'AFTERNOON_1' },
        { day_of_week: 4, shift: 'AFTERNOON_2' },
        { day_of_week: 5, shift: 'EVENING_1' },
        { day_of_week: 7, shift: 'AFTERNOON_2' },
      ],
    },
    {
      email: 'khanhlinh.sp@hueuni.edu.vn',
      full_name: 'Võ Khánh Linh',
      phone: '0935111205',
      student_code: '23S1010074',
      avatarStyle: { gender: 'female', bgFrom: '#fce7f3', bgTo: '#ede9fe', shirt: '#db2777', hair: '#1f2937', glasses: false, hairStyle: 'ponytail' },
      student_email: '23s1010074@dhsphue.edu.vn',
      university: 'ĐH Sư phạm - ĐH Huế',
      major: 'Sư phạm Vật lý',
      subjects: [KHTN, 'Toán'],
      grade_levels: ['THCS', 'THPT'],
      wards: ['Phú Xuân', 'Thuận Hóa', 'Vỹ Dạ'],
      hourly_rate: 155000,
      bio: 'Sinh viên khoa Vật lý ĐH Sư phạm Huế. Giảng dạy trực quan bằng thí nghiệm mô phỏng, giúp học sinh hiểu sâu bản chất Khoa học tự nhiên (Lý, Hóa, Sinh).',
      verification_status: 'VERIFIED',
      reputation_score: 4.9,
      cohort: '2023-2027',
      dob: '27/02/2005',
      class_name: 'SP Lý 1A',
      faculty: 'Vật lý',
      schedules: [
        { day_of_week: 2, shift: 'MORNING_1' },
        { day_of_week: 3, shift: 'AFTERNOON_1' },
        { day_of_week: 4, shift: 'EVENING_1' },
        { day_of_week: 6, shift: 'EVENING_2' },
        { day_of_week: 8, shift: 'EVENING_1' },
      ],
    },
    {
      email: 'ngocmai.nn@hueuni.edu.vn',
      full_name: 'Hồ Thị Ngọc Mai',
      phone: '0935111206',
      student_code: '22F7010205',
      avatarStyle: { gender: 'female', bgFrom: '#ede9fe', bgTo: '#dbeafe', shirt: '#6366f1', hair: '#18181b', glasses: false, hairStyle: 'long' },
      student_email: '22f7010205@hucfl.edu.vn',
      university: 'ĐH Sư phạm - ĐH Huế',
      major: 'Sư phạm Ngữ văn & Lịch sử',
      subjects: ['Văn', 'Lịch sử', 'Địa lý'],
      grade_levels: ['THCS', 'THPT'],
      wards: ['Thủy Xuân', 'An Cựu', 'Thuận Hóa'],
      hourly_rate: 140000,
      bio: 'Sinh viên năm 3 khoa Ngữ văn ĐH Sư phạm Huế, giải Nhì HSG Văn cấp tỉnh. Chuyên kèm môn Văn, Lịch sử và Địa lý khối C00 với phương pháp sơ đồ tư duy dễ nhớ.',
      verification_status: 'VERIFIED',
      reputation_score: 4.85,
      cohort: '2022-2026',
      dob: '16/09/2004',
      class_name: 'SP Văn 2B',
      faculty: 'Ngữ văn',
      schedules: [
        { day_of_week: 2, shift: 'EVENING_1' },
        { day_of_week: 3, shift: 'EVENING_2' },
        { day_of_week: 5, shift: 'EVENING_1' },
        { day_of_week: 7, shift: 'MORNING_1' },
        { day_of_week: 7, shift: 'MORNING_2' },
      ],
    },
    {
      email: 'duykhang.kt@hueuni.edu.vn',
      full_name: 'Đặng Duy Khang',
      phone: '0935111207',
      student_code: '23K4010112',
      avatarStyle: { gender: 'male', bgFrom: '#e2e8f0', bgTo: '#dbeafe', shirt: '#334155', hair: '#0f172a', glasses: true, hairStyle: 'swept' },
      student_email: '23k4010112@hce.edu.vn',
      university: 'ĐH Khoa học - ĐH Huế',
      major: 'Công nghệ thông tin',
      subjects: ['Tin học', 'Toán', 'Tiếng Anh'],
      grade_levels: ['THCS', 'THPT'],
      wards: ['An Cựu', 'Thuận Hóa'],
      hourly_rate: 135000,
      bio: 'Sinh viên năm 2 ngành Công nghệ thông tin - ĐH Khoa học Huế. Đam mê giảng dạy Tin học lập trình (Python, Scratch, C++) và Toán tư duy cho học sinh tại TP. Huế.',
      verification_status: 'PENDING',
      reputation_score: 5.0,
      cohort: '2023-2027',
      dob: '03/07/2005',
      class_name: 'CNTT K47B',
      faculty: 'Công nghệ thông tin',
      schedules: [
        { day_of_week: 3, shift: 'EVENING_1' },
        { day_of_week: 5, shift: 'EVENING_2' },
        { day_of_week: 7, shift: 'AFTERNOON_1' },
      ],
    },
    {
      email: 'thuha.kh@hueuni.edu.vn',
      full_name: 'Bùi Thị Thu Hà',
      phone: '0935111208',
      student_code: '23T1020456',
      avatarStyle: { gender: 'female', bgFrom: '#ccfbf1', bgTo: '#e0e7ff', shirt: '#0d9488', hair: '#1f2937', glasses: false, hairStyle: 'bob' },
      student_email: '23t1020456@husc.edu.vn',
      university: 'ĐH Khoa học - ĐH Huế',
      major: 'Địa lý học & Lịch sử',
      subjects: ['Văn', 'Địa lý', 'Lịch sử'],
      grade_levels: ['THCS', 'THPT'],
      wards: ['Phú Xuân', 'Vỹ Dạ', 'Thủy Xuân'],
      hourly_rate: 130000,
      bio: 'Sinh viên năm 2 ĐH Khoa học Huế. Đang chờ xác thực thẻ sinh viên, mong muốn đồng hành cùng học sinh ôn luyện Văn, Lịch sử và Địa lý hiệu quả.',
      verification_status: 'PENDING',
      reputation_score: 5.0,
      cohort: '2023-2027',
      dob: '21/12/2005',
      class_name: 'ĐỊA LÝ K47A',
      faculty: 'Địa lý - Địa chất',
      schedules: [
        { day_of_week: 2, shift: 'AFTERNOON_1' },
        { day_of_week: 4, shift: 'EVENING_1' },
        { day_of_week: 6, shift: 'AFTERNOON_2' },
        { day_of_week: 8, shift: 'MORNING_2' },
      ],
    },
  ];

  const createdTutors = [];
  for (const t of tutorsSeedData) {
    const cardFilename = createSampleStudentCard(`card_${t.student_code}.svg`, {
      fullName: t.full_name,
      dob: t.dob,
      className: t.class_name,
      faculty: t.faculty,
      studentCode: t.student_code,
      university: t.university,
      major: t.major,
      cohort: t.cohort,
      avatarStyle: t.avatarStyle,
    });
    const avatarUrl = createSampleTutorAvatar(`avatar_${t.student_code}.svg`, t.avatarStyle);

    const user = await prisma.user.create({
      data: {
        email: t.email,
        password_hash: defaultPassword,
        full_name: t.full_name,
        phone: t.phone,
        role: 'TUTOR',
        is_active: true,
        tutor_profile: {
          create: {
            student_code: t.student_code,
            student_email: t.student_email,
            university: t.university,
            major: t.major,
            subjects: t.subjects,
            grade_levels: t.grade_levels,
            wards: t.wards,
            hourly_rate: t.hourly_rate,
            bio: t.bio,
            avatar_url: avatarUrl,
            student_card_url: cardFilename,
            verification_status: t.verification_status,
            reputation_score: 0,
            total_reviews: 0,
            availability_schedules: {
              create: t.schedules,
            },
          },
        },
      },
      include: { tutor_profile: true },
    });
    createdTutors.push(user);
  }

  // 3. Tạo 4 Học sinh THCS - THPT tại các phường Thuận Hóa, An Cựu, Vỹ Dạ, Phú Xuân
  const studentsSeedData = [
    {
      email: 'hocsinh1@gmail.com',
      full_name: 'Nguyễn Hoàng Gia Bảo',
      phone: '0914222301',
      ward: 'Thuận Hóa',
      address: 'Số 42 đường Lê Lợi, Phường Thuận Hóa, TP. Huế',
      student_grade: 'Lớp 12',
      school_name: 'THPT Hai Bà Trưng - TP. Huế',
    },
    {
      email: 'hocsinh2@gmail.com',
      full_name: 'Trần Lê Bảo Trâm',
      phone: '0914222302',
      ward: 'An Cựu',
      address: 'Số 118 đường Hùng Vương, Phường An Cựu, TP. Huế',
      student_grade: 'Lớp 9',
      school_name: 'THCS Nguyễn Tri Phương - TP. Huế',
    },
    {
      email: 'hocsinh3@gmail.com',
      full_name: 'Lê Minh Khôi',
      phone: '0914222303',
      ward: 'Vỹ Dạ',
      address: 'Số 25 đường Phạm Văn Đồng, Phường Vỹ Dạ, TP. Huế',
      student_grade: 'Lớp 8',
      school_name: 'THCS Chu Văn An - TP. Huế',
    },
    {
      email: 'hocsinh4@gmail.com',
      full_name: 'Phan Ngọc Thảo Vy',
      phone: '0914222304',
      ward: 'Phú Xuân',
      address: 'Số 89 đường Đặng Thái Thân, Phường Phú Xuân, TP. Huế',
      student_grade: 'Lớp 11',
      school_name: 'THPT Nguyễn Huệ - TP. Huế',
    },
  ];

  const createdStudents = [];
  for (const s of studentsSeedData) {
    const user = await prisma.user.create({
      data: {
        email: s.email,
        password_hash: defaultPassword,
        full_name: s.full_name,
        phone: s.phone,
        role: 'STUDENT',
        is_active: true,
        student_profile: {
          create: {
            ward: s.ward,
            address: s.address,
            student_grade: s.student_grade,
            school_name: s.school_name,
            reputation_score: 5.0,
          },
        },
      },
      include: { student_profile: true },
    });
    createdStudents.push(user);
  }

  // 4. Tạo 8 Yêu cầu tìm gia sư phủ đầy đủ 5 nhóm môn (4 nhóm chính + Tin học, Lịch sử, Địa lý)
  const req1 = await prisma.tutoringRequest.create({
    data: {
      student_id: createdStudents[0].student_profile.id,
      title: 'Tìm gia sư Toán 12 luyện thi THPT Quốc gia mục tiêu 8.5+',
      subject: 'Toán',
      grade_level: 'THPT',
      ward: 'Thuận Hóa',
      desired_schedules: [
        { day_of_week: 2, shift: 'EVENING_1' },
        { day_of_week: 4, shift: 'EVENING_1' },
        { day_of_week: 6, shift: 'EVENING_1' },
      ],
      current_level: 'Học lực khá (7.2 điểm), nắm chắc đại số nhưng còn yếu phần Hình học Oxyz và bài toán thực tế.',
      learning_goal: 'Đạt từ 8.5 điểm môn Toán kỳ thi tốt nghiệp THPT để xét tuyển Đại học Kinh tế.',
      offered_rate: 160000,
      status: 'MATCHED',
    },
  });

  const req2 = await prisma.tutoringRequest.create({
    data: {
      student_id: createdStudents[1].student_profile.id,
      title: 'Cần gia sư Tiếng Anh lớp 9 ôn thi vào lớp 10 THPT Hai Bà Trưng',
      subject: 'Tiếng Anh',
      grade_level: 'THCS',
      ward: 'An Cựu',
      desired_schedules: [
        { day_of_week: 3, shift: 'EVENING_1' },
        { day_of_week: 5, shift: 'EVENING_1' },
        { day_of_week: 7, shift: 'MORNING_2' },
      ],
      current_level: 'Trung bình khá (6.5 điểm), vốn từ vựng còn hạn chế và hay nhầm lẫn câu điều kiện, mệnh đề quan hệ.',
      learning_goal: 'Củng cố ngữ pháp trọng tâm lớp 9, luyện đề thi vào 10 đạt 8.0+.',
      offered_rate: 170000,
      status: 'MATCHED',
    },
  });

  const req3 = await prisma.tutoringRequest.create({
    data: {
      student_id: createdStudents[2].student_profile.id,
      title: 'Tìm sinh viên dạy kèm Khoa học tự nhiên (Lý, Hóa, Sinh) lớp 8 tại Vỹ Dạ',
      subject: KHTN,
      grade_level: 'THCS',
      ward: 'Vỹ Dạ',
      desired_schedules: [
        { day_of_week: 3, shift: 'EVENING_1' },
        { day_of_week: 6, shift: 'EVENING_1' },
      ],
      current_level: 'Học sinh lớp 8 học tốt phần Sinh học nhưng gặp khó khăn ở phần Hóa học (mol, phương trình phản ứng) và Áp suất Vật lý.',
      learning_goal: 'Hiểu bản chất bài tập tính toán KHTN 8, đạt học sinh giỏi cuối năm.',
      offered_rate: 150000,
      status: 'MATCHED',
    },
  });

  // Lưu ý: Không tạo sẵn yêu cầu ở trạng thái OPEN trong dữ liệu mẫu
  // để trang Tìm lớp của Gia sư chỉ hiển thị các yêu cầu thực tế do Học sinh đăng mới.

  // 5. Tạo 3 Lớp học mẫu kèm Lộ trình học tập & Điểm danh
  const now = new Date();
  const daysAgo = (n) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000);

  const class1 = await prisma.class.create({
    data: {
      request_id: req1.id,
      tutor_id: createdTutors[0].tutor_profile.id,
      student_id: createdStudents[0].student_profile.id,
      subject: 'Toán',
      grade_level: 'THPT',
      rate_per_session: 160000,
      status: 'ACTIVE',
      trial_confirmed: true,
      trial_date: daysAgo(21),
      agreed_schedules: [
        { day_of_week: 2, shift: 'EVENING_1' },
        { day_of_week: 4, shift: 'EVENING_1' },
        { day_of_week: 6, shift: 'EVENING_1' },
      ],
      learning_path: {
        create: {
          summary:
            'Lộ trình 6 tuần tăng tốc môn Toán 12 cho học sinh mức Khá (7.2) hướng tới mục tiêu 8.5+ kỳ thi THPT Quốc gia, tập trung vào Hàm số, Tích phân và Hình học không gian Oxyz.',
          generated_by_ai: true,
          milestones: {
            create: [
              {
                week_number: 1,
                topic_title: 'Ứng dụng đạo hàm & Khảo sát hàm số nâng cao',
                objectives: 'Thành thạo cực trị, tương giao đồ thị chứa tham số m và bài toán tối ưu thực tế.',
                status: 'COMPLETED',
                tutor_note: 'Em tiếp thu rất nhanh, đã làm đúng 90% bộ đề vận dụng mức 8 điểm.',
              },
              {
                week_number: 2,
                topic_title: 'Nguyên hàm - Tích phân và ứng dụng diện tích, thể tích',
                objectives: 'Nắm vững phương pháp đổi biến, từng phần và tính diện tích hình phẳng giới hạn bởi đồ thị.',
                status: 'COMPLETED',
                tutor_note: 'Đã hoàn thành 40 câu trắc nghiệm chuẩn cấu trúc mới, cần chú ý dấu khi phá trị tuyệt đối.',
              },
              {
                week_number: 3,
                topic_title: 'Hệ tọa độ trong không gian Oxyz - Đường thẳng & Mặt phẳng',
                objectives: 'Lập phương trình mặt phẳng, đường thẳng, tính góc và khoảng cách trong không gian Oxyz.',
                status: 'IN_PROGRESS',
                tutor_note: 'Đang luyện chuyên sâu dạng hình chiếu vuông góc và điểm đối xứng.',
              },
              {
                week_number: 4,
                topic_title: 'Mặt cầu và bài toán cực trị hình học Oxyz',
                objectives: 'Giải quyết các dạng tương giao mặt cầu - mặt phẳng - đường thẳng ở mức vận dụng.',
                status: 'PENDING',
              },
              {
                week_number: 5,
                topic_title: 'Xác suất có điều kiện & Thống kê mẫu số liệu ghép nhóm',
                objectives: 'Ôn tập công thức Bayes, biến cố độc lập và các số đặc trưng đo độ phân tán.',
                status: 'PENDING',
              },
              {
                week_number: 6,
                topic_title: 'Tổng ôn luyện đề chuẩn cấu trúc THPT Quốc gia',
                objectives: 'Giải 3 đề thi thử bấm giờ 90 phút, tối ưu chiến thuật phân bổ thời gian đạt 8.5+.',
                status: 'PENDING',
              },
            ],
          },
        },
      },
      attendance_logs: {
        create: [
          {
            session_date: daysAgo(18),
            duration_hours: 1.5,
            lesson_content: 'Khảo sát hàm số bậc 3, hàm phân thức và bài toán chứa tham số m.',
            student_progress: 'Học sinh tập trung tốt, tự giải được 12/15 bài tập tự luận ngắn.',
            status: 'CONFIRMED',
          },
          {
            session_date: daysAgo(14),
            duration_hours: 1.5,
            lesson_content: 'Luyện kỹ năng tính tích phân đổi biến và ứng dụng tính thể tích khối tròn xoay.',
            student_progress: 'Tiến bộ rõ rệt về tốc độ bấm máy kiểm tra kết quả và trình bày logic.',
            status: 'CONFIRMED',
          },
          {
            session_date: daysAgo(9),
            duration_hours: 2.0,
            lesson_content: 'Khởi động chuyên đề Oxyz: Tích có hướng, phương trình mặt phẳng và khoảng cách.',
            student_progress: 'Nắm chắc công thức cơ bản, làm tốt phần bài tập thông hiểu.',
            status: 'CONFIRMED',
          },
          {
            session_date: daysAgo(2),
            duration_hours: 1.5,
            lesson_content: 'Phương trình đường thẳng trong Oxyz và vị trí tương đối giữa đường thẳng với mặt phẳng.',
            student_progress: 'Hoàn thành 85% phiếu bài tập trên lớp, giao thêm 10 câu ôn ở nhà.',
            status: 'PENDING_CONFIRM',
          },
        ],
      },
    },
  });

  const class2 = await prisma.class.create({
    data: {
      request_id: req2.id,
      tutor_id: createdTutors[1].tutor_profile.id,
      student_id: createdStudents[1].student_profile.id,
      subject: 'Tiếng Anh',
      grade_level: 'THCS',
      rate_per_session: 170000,
      status: 'ACTIVE',
      trial_confirmed: true,
      trial_date: daysAgo(16),
      agreed_schedules: [
        { day_of_week: 3, shift: 'EVENING_1' },
        { day_of_week: 5, shift: 'EVENING_1' },
        { day_of_week: 7, shift: 'MORNING_2' },
      ],
      learning_path: {
        create: {
          summary:
            'Lộ trình 6 tuần bứt phá Tiếng Anh lớp 9 ôn thi vào lớp 10 TP. Huế, củng cố nền tảng ngữ pháp, mở rộng từ vựng theo chủ đề và luyện đề chuẩn Sở GD&ĐT.',
          generated_by_ai: true,
          milestones: {
            create: [
              {
                week_number: 1,
                topic_title: 'Hệ thống hóa 12 thì cơ bản & Sự hòa hợp Chủ ngữ - Động từ',
                objectives: 'Phân biệt chính xác dấu hiệu nhận biết các thì hay ra trong đề thi tuyển sinh lớp 10.',
                status: 'COMPLETED',
                tutor_note: 'Em làm bài test kiểm tra đạt 8.25/10, đã khắc phục lỗi chia động từ.',
              },
              {
                week_number: 2,
                topic_title: 'Câu bị động, Câu điều kiện loại 1-2-3 và Câu ước (Wish)',
                objectives: 'Viết lại câu không đổi nghĩa và xử lý bài tập trắc nghiệm bẫy ngữ pháp.',
                status: 'IN_PROGRESS',
                tutor_note: 'Đã vững câu điều kiện loại 1 và 2, buổi tới luyện thêm dạng đảo ngữ và Wish.',
              },
              {
                week_number: 3,
                topic_title: 'Mệnh đề quan hệ & Câu tường thuật (Reported Speech)',
                objectives: 'Sử dụng đúng đại từ quan hệ who/whom/which/whose và quy tắc lùi thì.',
                status: 'PENDING',
              },
              {
                week_number: 4,
                topic_title: 'Cụm động từ (Phrasal Verbs) & Từ vựng trọng tâm lớp 9',
                objectives: 'Ghi nhớ 80 cụm động từ phổ biến và collocations theo sách giáo khoa Global Success.',
                status: 'PENDING',
              },
              {
                week_number: 5,
                topic_title: 'Chiến thuật đọc điền từ (Cloze Test) & Đọc hiểu đoạn văn',
                objectives: 'Rèn kỹ năng skimming, scanning tìm từ khóa nhanh và đoán nghĩa theo ngữ cảnh.',
                status: 'PENDING',
              },
              {
                week_number: 6,
                topic_title: 'Luyện đề thi tuyển sinh lớp 10 Thừa Thiên Huế các năm gần đây',
                objectives: 'Giải 4 đề chính thức bấm giờ 60 phút, rà soát lỗi sai thường gặp.',
                status: 'PENDING',
              },
            ],
          },
        },
      },
      attendance_logs: {
        create: [
          {
            session_date: daysAgo(12),
            duration_hours: 1.5,
            lesson_content: 'Tổng ôn 8 thì trọng tâm và bài tập chia động từ trong đoạn văn.',
            student_progress: 'Học sinh nhớ bài nhanh, tích cực đặt câu ví dụ.',
            status: 'CONFIRMED',
          },
          {
            session_date: daysAgo(7),
            duration_hours: 1.5,
            lesson_content: 'Chuyên đề Câu bị động các thì và bài tập chuyển đổi câu.',
            student_progress: 'Làm đúng 18/20 câu bài tập thực hành.',
            status: 'CONFIRMED',
          },
          {
            session_date: daysAgo(1),
            duration_hours: 1.5,
            lesson_content: 'Câu điều kiện loại 1, 2 và cấu trúc Unless.',
            student_progress: 'Nắm được cấu trúc, cần luyện thêm phần viết lại câu từ tình huống hiện tại.',
            status: 'PENDING_CONFIRM',
          },
        ],
      },
    },
  });

  const class3 = await prisma.class.create({
    data: {
      request_id: req3.id,
      tutor_id: createdTutors[2].tutor_profile.id,
      student_id: createdStudents[2].student_profile.id,
      subject: KHTN,
      grade_level: 'THCS',
      rate_per_session: 150000,
      status: 'TRIAL',
      trial_confirmed: true,
      trial_date: daysAgo(1),
      agreed_schedules: [
        { day_of_week: 3, shift: 'EVENING_1' },
        { day_of_week: 6, shift: 'EVENING_1' },
      ],
      learning_path: {
        create: {
          summary:
            'Lộ trình 4 tuần củng cố Khoa học tự nhiên (Lý, Hóa, Sinh) lớp 8, giúp học sinh nắm chắc kỹ năng lập phương trình hóa học và giải bài tập Áp suất.',
          generated_by_ai: true,
          milestones: {
            create: [
              {
                week_number: 1,
                topic_title: 'Mol, Tỉ khối chất khí & Định luật bảo toàn khối lượng',
                objectives: 'Tính toán thành thạo số mol, khối lượng mol và chuyển đổi đơn vị chuẩn.',
                status: 'IN_PROGRESS',
                tutor_note: 'Buổi học thử đã kiểm tra đầu vào, em nắm tốt phần lý thuyết, cần rèn công thức tính mol.',
              },
              {
                week_number: 2,
                topic_title: 'Cân bằng phương trình hóa học & Tính theo phương trình',
                objectives: 'Cân bằng nhanh phương trình phản ứng và tính lượng chất tham gia/sản phẩm.',
                status: 'PENDING',
              },
              {
                week_number: 3,
                topic_title: 'Khối lượng riêng, Áp suất chất rắn - chất lỏng và Lực đẩy Archimedes',
                objectives: 'Phân biệt công thức áp suất và vận dụng giải các bài toán thực tế.',
                status: 'PENDING',
              },
              {
                week_number: 4,
                topic_title: 'Acid - Base - Muối - Thang pH và Tổng kiểm tra đánh giá',
                objectives: 'Nhận biết tính chất hóa học cơ bản và làm bài kiểm tra tổng hợp 45 phút.',
                status: 'PENDING',
              },
            ],
          },
        },
      },
      attendance_logs: {
        create: [
          {
            session_date: daysAgo(1),
            duration_hours: 1.5,
            lesson_content: 'Buổi học thử: Đánh giá năng lực đầu vào phần Mol và Áp suất chất lỏng.',
            student_progress: 'Học sinh ngoan, hợp tác tốt, đã hiểu cách quy đổi khối lượng sang số mol.',
            is_trial: true,
            status: 'PENDING_CONFIRM',
          },
        ],
      },
    },
  });

  // 6. Tạo đánh giá định kỳ mẫu (reviews)
  await prisma.review.create({
    data: {
      class_id: class1.id,
      reviewer_id: createdStudents[0].id,
      reviewee_id: createdTutors[0].id,
      review_type: 'PERIODIC',
      period_label: 'Định kỳ đợt 1 — Tháng 11/2026',
      rating: 5,
      comment:
        'Chị Minh Anh giảng phần khảo sát hàm số rất dễ hiểu, nhiệt tình sửa từng lỗi trình bày giúp em tự tin hơn hẳn.',
      is_hidden: false,
      created_at: daysAgo(14),
    },
  });

  await prisma.review.create({
    data: {
      class_id: class1.id,
      reviewer_id: createdStudents[0].id,
      reviewee_id: createdTutors[0].id,
      review_type: 'PERIODIC',
      period_label: 'Định kỳ đợt 2 — Tháng 12/2026',
      rating: 5,
      comment:
        'Sau đợt học tích phân và Oxyz, tốc độ làm đề trắc nghiệm của em tăng rõ rệt. Chị luôn bám sát lộ trình AI và gửi nhận xét chi tiết sau mỗi buổi!',
      is_hidden: false,
      created_at: daysAgo(3),
    },
  });

  await prisma.review.create({
    data: {
      class_id: class2.id,
      reviewer_id: createdStudents[1].id,
      reviewee_id: createdTutors[1].id,
      review_type: 'PERIODIC',
      period_label: 'Định kỳ đợt 1 — Tháng 12/2026',
      rating: 5,
      comment:
        'Anh Bảo phát âm chuẩn, nhiệt tình và có lộ trình ôn thi lớp 10 rất bài bản. Em hoàn toàn yên tâm khi học cùng sinh viên ĐH Huế đã xác thực.',
      is_hidden: false,
      created_at: daysAgo(5),
    },
  });

  await prisma.review.create({
    data: {
      class_id: class1.id,
      reviewer_id: createdTutors[0].id,
      reviewee_id: createdStudents[0].id,
      review_type: 'PERIODIC',
      period_label: 'Định kỳ đợt 1 — Tháng 12/2026',
      rating: 5,
      comment: 'Học sinh ngoan, chuẩn bị bài đầy đủ và xác nhận điểm danh sau mỗi buổi học rất đúng giờ.',
      is_hidden: false,
      report_reason: null,
      created_at: daysAgo(4),
    },
  });

  await prisma.review.create({
    data: {
      class_id: class2.id,
      reviewer_id: createdTutors[1].id,
      reviewee_id: createdStudents[1].id,
      review_type: 'PERIODIC',
      period_label: 'Định kỳ đợt 1 — Tháng 12/2026',
      rating: 4,
      comment: 'Nội dung thử nghiệm có từ ngữ chưa phù hợp cần quản trị viên xem xét ẩn khỏi hệ thống.',
      is_hidden: false,
      report_reason: 'Báo cáo tự động: Đánh giá cần kiểm duyệt nội dung trước khi hiển thị công khai.',
      created_at: daysAgo(2),
    },
  });

  // 6b. Đồng bộ chính xác điểm đánh giá trung bình & tổng lượt đánh giá thực tế cho toàn bộ Gia sư từ bảng reviews
  for (const tutorUser of createdTutors) {
    const agg = await prisma.review.aggregate({
      where: {
        reviewee_id: tutorUser.id,
        is_hidden: false,
      },
      _avg: { rating: true },
      _count: { id: true },
    });

    const totalReviews = agg._count.id || 0;
    const avgRating = totalReviews > 0 ? Number(Number(agg._avg.rating || 0).toFixed(1)) : 0;

    await prisma.tutorProfile.update({
      where: { user_id: tutorUser.id },
      data: {
        reputation_score: avgRating,
        total_reviews: totalReviews,
      },
    });
  }

  // 7. Tạo thông báo mẫu (notifications)
  await prisma.notification.createMany({
    data: [
      {
        user_id: admin.id,
        title: 'Có 2 hồ sơ thẻ sinh viên chờ xác thực',
        message: 'Sinh viên Đặng Duy Khang (23K4010112) và Bùi Thị Thu Hà (23T1020456) vừa tải lên thẻ sinh viên ĐH Huế.',
        is_read: false,
        link: '/admin/verifications',
      },
      {
        user_id: createdStudents[0].id,
        title: 'Gia sư vừa tạo phiếu điểm danh mới',
        message: 'Trần Nguyễn Minh Anh đã ghi nhận buổi dạy môn Toán (1.5 giờ). Vui lòng kiểm tra và xác nhận.',
        is_read: false,
        link: `/classes/${class1.id}`,
      },
      {
        user_id: createdStudents[2].id,
        title: 'Hoàn tất buổi học thử môn Khoa học tự nhiên (Lý, Hóa, Sinh)',
        message: 'Bạn có thể xác nhận điểm danh và chốt mở lớp chính thức với gia sư Phạm Thị Phương Thảo.',
        is_read: false,
        link: `/classes/${class3.id}`,
      },
      {
        user_id: createdTutors[0].id,
        title: 'Hồ sơ sinh viên ĐH Huế đã được xác thực',
        message: 'Chúc mừng! Huy hiệu "Gia sư Sinh viên ĐH Huế – Đã xác thực" đã được kích hoạt trên hồ sơ của bạn.',
        is_read: true,
        link: '/tutor/profile',
      },
    ],
  });

  // 8. Tạo tin nhắn mẫu trong lớp học (class_messages)
  const hoursAgo = (h) => new Date(now.getTime() - h * 60 * 60 * 1000);
  await prisma.classMessage.createMany({
    data: [
      // Lớp 1: Toán THPT — Gia sư Trần Nguyễn Minh Anh (createdTutors[0]) & Học sinh (createdStudents[0])
      {
        class_id: class1.id,
        sender_id: createdTutors[0].id,
        content: 'Chào em! Tối nay 18:00 mình ôn tiếp chuyên đề Hệ tọa độ Oxyz nhé. Em xem trước các câu 1–10 trong phiếu bài tập chị gửi hôm trước nha.',
        is_read: true,
        created_at: hoursAgo(26),
      },
      {
        class_id: class1.id,
        sender_id: createdStudents[0].id,
        content: 'Dạ vâng chị ơi, em làm xong 8 câu rồi ạ. Còn câu 9 và câu 10 tìm hình chiếu vuông góc hơi vướng, tối nay chị hướng dẫn giúp em với ạ.',
        is_read: true,
        created_at: hoursAgo(24),
      },
      {
        class_id: class1.id,
        sender_id: createdTutors[0].id,
        content: 'Giỏi lắm! Tối nay chị sẽ giảng kỹ mẹo làm nhanh dạng hình chiếu vuông góc và khoảng cách để em làm trắc nghiệm trong 1 phút nhé.',
        is_read: false,
        created_at: hoursAgo(3),
      },

      // Lớp 2: Tiếng Anh THCS — Gia sư Lê Quốc Bảo (createdTutors[1]) & Học sinh (createdStudents[1])
      {
        class_id: class2.id,
        sender_id: createdTutors[1].id,
        content: 'Chào em, anh đã tổng hợp 50 cấu trúc viết lại câu thường ra trong đề thi vào lớp 10 TP. Huế. Buổi tới mình luyện kỹ phần câu điều kiện và câu gián tiếp nhé.',
        is_read: true,
        created_at: hoursAgo(18),
      },
      {
        class_id: class2.id,
        sender_id: createdStudents[1].id,
        content: 'Dạ em cảm ơn anh Bảo ạ! Em đã học thuộc bảng động từ bất quy tắc anh dặn rồi ạ.',
        is_read: false,
        created_at: hoursAgo(2),
      },

      // Lớp 3: Khoa học tự nhiên (TRIAL) — Gia sư Phạm Thị Phương Thảo (createdTutors[2]) & Học sinh (createdStudents[2])
      {
        class_id: class3.id,
        sender_id: createdTutors[2].id,
        content: 'Chào em! Cảm ơn em đã tham gia buổi học thử môn Khoa học tự nhiên hôm qua. Nếu em thấy phù hợp với cách giảng của chị, em có thể bấm Chốt mở lớp chính thức để mình bắt đầu tuần 2 nhé!',
        is_read: false,
        created_at: hoursAgo(5),
      },
    ],
  });

  console.log('✅ Seed dữ liệu mẫu chuẩn 5 nhóm môn học thành công!');
}

main()
  .catch((e) => {
    console.error('❌ Lỗi khi seed dữ liệu:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
