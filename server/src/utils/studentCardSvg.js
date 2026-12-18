/**
 * Bộ sinh mẫu đồ họa Thẻ Sinh viên Đại học Huế (5 trường thành viên) dạng SVG vector sắc nét.
 * Chỉ sử dụng dữ liệu giả định của các gia sư mẫu trong hệ thống — tuyệt đối không chứa thông tin cá nhân thật hay số thẻ ngân hàng.
 */

function escapeXml(val = '') {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function renderBarcodeSvg(code, x, y, width, height, barColor = '#111827') {
  const seed = String(code || '22S1020015');
  const bars = [];
  let cursor = x;
  const maxX = x + width;
  let i = 0;

  while (cursor < maxX - 3) {
    const ch = seed.charCodeAt(i % seed.length) + i * 17;
    const barW = (ch % 3) + 1.4;
    const gapW = ((ch >> 2) % 3) + 1.5;
    if (cursor + barW <= maxX) {
      bars.push(
        `<rect x="${cursor.toFixed(1)}" y="${y}" width="${barW.toFixed(1)}" height="${height}" fill="${barColor}"/>`
      );
    }
    cursor += barW + gapW;
    i += 1;
  }
  return bars.join('');
}

function renderEmvChipSvg(x, y, variant = 'gold') {
  const isGold = variant === 'gold';
  const fillGradId = `chipGrad_${x}_${y}_${variant}`;
  const c1 = isGold ? '#f3d98b' : '#d8dee6';
  const c2 = isGold ? '#d4a644' : '#9aa5b4';
  const stroke = isGold ? '#8d6a1f' : '#5f6c7b';

  return `
    <defs>
      <linearGradient id="${fillGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <g transform="translate(${x}, ${y})">
      <rect width="78" height="60" rx="10" fill="url(#${fillGradId})" stroke="${stroke}" stroke-width="1.6"/>
      <line x1="0" y1="20" x2="26" y2="20" stroke="${stroke}" stroke-width="1.3"/>
      <line x1="0" y1="40" x2="26" y2="40" stroke="${stroke}" stroke-width="1.3"/>
      <line x1="52" y1="20" x2="78" y2="20" stroke="${stroke}" stroke-width="1.3"/>
      <line x1="52" y1="40" x2="78" y2="40" stroke="${stroke}" stroke-width="1.3"/>
      <line x1="26" y1="0" x2="26" y2="60" stroke="${stroke}" stroke-width="1.3"/>
      <line x1="52" y1="0" x2="52" y2="60" stroke="${stroke}" stroke-width="1.3"/>
      <rect x="26" y="16" width="26" height="28" rx="4" fill="none" stroke="${stroke}" stroke-width="1.3"/>
    </g>
  `;
}

function renderContactlessSvg(x, y, color = '#64748b') {
  return `
    <g transform="translate(${x}, ${y})" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round">
      <path d="M4 11 A10 10 0 0 1 4 27"/>
      <path d="M10 6 A16 16 0 0 1 10 32"/>
      <path d="M16 1 A22 22 0 0 1 16 37"/>
    </g>
  `;
}

function renderStudentIdPortrait({
  x,
  y,
  w,
  h,
  bgColor = '#2563ab',
  borderColor = '#cbd5e1',
  avatarStyle = {},
}) {
  const {
    gender = 'female',
    hair = '#1e293b',
    glasses = false,
    hairStyle = 'long',
  } = avatarStyle;

  const clipId = `portraitClip_${x}_${y}`;

  const backHair =
    gender === 'female'
      ? hairStyle === 'bob'
        ? `<path d="M48 92 C46 52, 74 34, 110 34 C146 34, 174 52, 172 92 C174 128, 166 158, 154 170 L66 170 C54 158, 46 128, 48 92 Z" fill="${hair}"/>`
        : hairStyle === 'ponytail'
          ? `<circle cx="152" cy="82" r="24" fill="${hair}"/><path d="M56 92 C56 50, 78 34, 110 34 C142 34, 164 50, 164 92 C164 116, 158 134, 150 144 L70 144 C62 134, 56 116, 56 92 Z" fill="${hair}"/>`
          : `<path d="M48 94 C46 48, 72 32, 110 32 C148 32, 174 48, 172 94 C174 146, 170 194, 160 226 L60 226 C50 194, 46 146, 48 94 Z" fill="${hair}"/>`
      : `<path d="M60 96 C60 50, 80 34, 110 34 C140 34, 160 50, 160 96 C160 112, 154 122, 148 128 L72 128 C66 122, 60 112, 60 96 Z" fill="${hair}"/>`;

  const frontHair =
    gender === 'female'
      ? `<path d="M62 88 C68 54, 88 42, 110 42 C134 42, 152 54, 158 88 C146 72, 132 65, 114 64 C96 66, 76 74, 62 88 Z" fill="${hair}"/>`
      : hairStyle === 'swept'
        ? `<path d="M62 90 C66 54, 86 38, 114 40 C140 42, 156 58, 158 88 C144 72, 126 64, 98 68 C82 72, 72 80, 62 90 Z" fill="${hair}"/>`
        : `<path d="M64 86 C68 54, 86 40, 110 40 C134 40, 152 54, 156 86 C144 68, 128 62, 110 62 C92 62, 76 68, 64 86 Z" fill="${hair}"/>`;

  const glassesSvg = glasses
    ? `<g stroke="#1e293b" stroke-width="2.8" fill="rgba(255,255,255,0.22)">
         <rect x="75" y="96" width="28" height="18" rx="6"/>
         <rect x="117" y="96" width="28" height="18" rx="6"/>
         <line x1="103" y1="104" x2="117" y2="104"/>
       </g>`
    : '';

  return `
    <defs>
      <clipPath id="${clipId}">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>
      </clipPath>
    </defs>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${bgColor}" stroke="${borderColor}" stroke-width="1.5"/>
    <g clip-path="url(#${clipId})">
      <g transform="translate(${x}, ${y}) scale(${(w / 220).toFixed(4)}, ${(h / 270).toFixed(4)})">
        ${backHair}
        <!-- Áo sơ mi trắng sinh viên -->
        <path d="M18 270 C24 202, 58 176, 110 176 C162 176, 196 202, 202 270 Z" fill="#f8fafc"/>
        <path d="M84 176 L110 212 L136 176" fill="none" stroke="#cbd5e1" stroke-width="3.5"/>
        <polygon points="84,176 110,210 92,216 74,190" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
        <polygon points="136,176 110,210 128,216 146,190" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
        <circle cx="110" cy="226" r="2.6" fill="#94a3b8"/>
        <circle cx="110" cy="246" r="2.6" fill="#94a3b8"/>

        <!-- Cổ & khuôn mặt -->
        <rect x="94" y="148" width="32" height="36" rx="12" fill="#efc29b"/>
        <path d="M94 160 Q110 172 126 160 L126 150 L94 150 Z" fill="#dba980" opacity="0.5"/>
        <circle cx="66" cy="110" r="9" fill="#efc29b"/>
        <circle cx="154" cy="110" r="9" fill="#efc29b"/>
        <ellipse cx="110" cy="106" rx="44" ry="50" fill="#f7cfb0"/>

        <!-- Lông mày, mắt, mũi, miệng -->
        <path d="M80 93 Q89 88 99 92" fill="none" stroke="${hair}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M121 92 Q131 88 140 93" fill="none" stroke="${hair}" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="90" cy="106" r="4.2" fill="#1e293b"/>
        <circle cx="130" cy="106" r="4.2" fill="#1e293b"/>
        <circle cx="91.5" cy="104.5" r="1.4" fill="#ffffff"/>
        <circle cx="131.5" cy="104.5" r="1.4" fill="#ffffff"/>
        <path d="M110 109 L107.5 119 L112.5 120" fill="none" stroke="#cfa07a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M98 132 Q110 141 122 132" fill="none" stroke="#b95c4b" stroke-width="2.8" stroke-linecap="round"/>
        ${glassesSvg}
        ${frontHair}
      </g>
    </g>
  `;
}

function resolveCollegeTemplate(university = '') {
  const u = university.toLowerCase();
  if (u.includes('ngoại ngữ') || u.includes('hucfl')) return 'HUCFL';
  if (u.includes('sư phạm') || u.includes('dhsphue')) return 'HUCE';
  if (u.includes('kinh tế') || u.includes('hce')) return 'HCE';
  if (u.includes('y dược') || u.includes('hueump')) return 'HUEUMP';
  return 'HUSC';
}

/**
 * 1. KHUÔN MẪU TRƯỜNG ĐẠI HỌC NGOẠI NGỮ – ĐẠI HỌC HUẾ
 * Thanh tiêu đề xanh dương đậm, dải xanh nhạt, thân nền kem sáng, nhãn đỏ THẺ SINH VIÊN,
 * ảnh chân dung bên trái, thông tin bên phải, MSSV + mã vạch mô phỏng phía dưới.
 */
function buildHucflCard({ fullName, dob, className, faculty, cohort, studentCode, avatarStyle }) {
  const validRange = cohort || '2021-2025';
  const startYr = validRange.split('-')[0]?.slice(-2) || '21';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="856" height="540" viewBox="0 0 856 540">
  <defs>
    <linearGradient id="hucflTop" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0b4682"/>
      <stop offset="50%" stop-color="#145aa1"/>
      <stop offset="100%" stop-color="#0b4682"/>
    </linearGradient>
    <linearGradient id="hucflBody" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#faf6e6"/>
      <stop offset="100%" stop-color="#efe8cb"/>
    </linearGradient>
    <clipPath id="hucflClip">
      <rect width="856" height="540" rx="26"/>
    </clipPath>
  </defs>

  <g clip-path="url(#hucflClip)">
    <!-- Nền kem sáng -->
    <rect width="856" height="540" fill="url(#hucflBody)"/>

    <!-- Thanh tiêu đề xanh dương đậm -->
    <rect width="856" height="114" fill="url(#hucflTop)"/>
    <rect y="114" width="856" height="14" fill="#9ecae8"/>

    <!-- Huy hiệu ĐH Huế bên trái -->
    <g transform="translate(46, 16)">
      <path d="M0 0 L76 0 L72 52 Q38 86 4 52 Z" fill="#c94b3b" stroke="#f8fafc" stroke-width="2.5"/>
      <circle cx="38" cy="34" r="19" fill="none" stroke="#fde68a" stroke-width="2.2"/>
      <path d="M26 36 L38 20 L50 36 L38 48 Z" fill="#fde68a" opacity="0.9"/>
      <text x="38" y="68" text-anchor="middle" font-family="Arial, sans-serif" font-size="8" font-weight="bold" fill="#ffffff">ĐH HUẾ</text>
    </g>

    <!-- Logo tròn ĐH Ngoại ngữ bên phải -->
    <g transform="translate(768, 57)">
      <circle r="44" fill="#f8fafc" stroke="#0b4682" stroke-width="2"/>
      <polygon points="0,-34 34,0 0,34 -34,0" fill="none" stroke="#145aa1" stroke-width="3"/>
      <path d="M0,-26 L18,10 L-18,10 Z" fill="none" stroke="#0b4682" stroke-width="3"/>
      <line x1="0" y1="-34" x2="0" y2="34" stroke="#145aa1" stroke-width="2.5"/>
      <line x1="-26" y1="0" x2="26" y2="0" stroke="#145aa1" stroke-width="2"/>
    </g>

    <!-- Tên trường -->
    <text x="428" y="48" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="25" font-weight="bold" fill="#ffffff" letter-spacing="1">ĐẠI HỌC HUẾ</text>
    <text x="428" y="90" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="27" font-weight="bold" fill="#ffffff" letter-spacing="0.6">TRƯỜNG ĐẠI HỌC NGOẠI NGỮ</text>

    <!-- Mũi tên chỉ hướng màu đỏ hồng bên trái -->
    <polygon points="18,266 44,246 44,258 56,258 56,274 44,274 44,286" fill="#c83760"/>

    <!-- Ảnh chân dung bên trái -->
    ${renderStudentIdPortrait({
      x: 72,
      y: 152,
      w: 172,
      h: 222,
      bgColor: '#2d5c9e',
      borderColor: '#d6d3c4',
      avatarStyle,
    })}

    <!-- Thông tin sinh viên bên phải -->
    <text x="530" y="182" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="36" font-weight="bold" fill="#be3155" letter-spacing="1.2">THẺ SINH VIÊN</text>

    <text x="278" y="226" font-family="Georgia, 'Times New Roman', serif" font-size="27" font-weight="bold" fill="#111827">${escapeXml(fullName.toUpperCase())}</text>

    <g font-family="Georgia, 'Times New Roman', serif" font-size="21">
      <text x="278" y="268" fill="#1f2937">Ngày sinh:</text>
      <text x="412" y="268" font-weight="bold" fill="#111827">${escapeXml(dob)}</text>

      <text x="278" y="306" fill="#1f2937">Lớp</text>
      <text x="396" y="306" fill="#1f2937">:</text>
      <text x="412" y="306" font-weight="bold" fill="#111827">${escapeXml(className)}</text>

      <text x="278" y="344" fill="#1f2937">Khoa</text>
      <text x="396" y="344" fill="#1f2937">:</text>
      <text x="412" y="344" font-weight="bold" fill="#111827">${escapeXml(faculty.toUpperCase())}</text>

      <text x="278" y="382" fill="#1f2937">Khóa học</text>
      <text x="396" y="382" fill="#1f2937">:</text>
      <text x="412" y="382" font-weight="bold" fill="#111827">${escapeXml(validRange)}</text>
    </g>

    <!-- Dải đáy chứa MSSV & Mã vạch mô phỏng -->
    <rect y="408" width="856" height="132" fill="#f3eff4"/>
    <line x1="0" y1="408" x2="856" y2="408" stroke="#e2dce6" stroke-width="2"/>

    <text x="58" y="438" font-family="Georgia, 'Times New Roman', serif" font-size="20" font-weight="bold" fill="#1f2937">
      MSSV: <tspan font-family="'Courier New', monospace" font-size="22" fill="#0f172a">${escapeXml(studentCode)}</tspan>
    </text>
    ${renderBarcodeSvg(studentCode, 46, 452, 344, 62, '#18181b')}

    <!-- Thông tin hiệu lực & định danh học thuật bên phải -->
    <text x="436" y="454" font-family="'Courier New', monospace" font-size="24" font-weight="bold" fill="#1e293b">HUCFL • ${escapeXml(studentCode)}</text>
    <text x="555" y="492" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#64748b">VALID</text>
    <text x="555" y="508" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#64748b">FROM</text>
    <text x="614" y="505" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#be3155">09/${escapeXml(startYr)}</text>
    <rect x="706" y="476" width="114" height="36" rx="8" fill="#e0eefb" stroke="#9ecae8" stroke-width="1.5"/>
    <text x="763" y="499" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#0b4682">HUE UNI</text>
  </g>
  <rect width="856" height="540" rx="26" fill="none" stroke="#cbd5e1" stroke-width="2"/>
</svg>`;
}

/**
 * 2. KHUÔN MẪU TRƯỜNG ĐẠI HỌC SƯ PHẠM – ĐẠI HỌC HUẾ
 * Nền trắng hiện đại, dải tiêu đề bên trái, biểu tượng chip thẻ thông minh màu vàng đồng + NFC,
 * ảnh chân dung nền xanh dương và thông tin ngành/MSSV rõ nét.
 */
function buildHuceCard({ fullName, dob, major, cohort, studentCode, avatarStyle }) {
  const validRange = cohort || '2022-2026';
  const [yStart = '2022', yEnd = '2026'] = validRange.split('-');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="856" height="540" viewBox="0 0 856 540">
  <defs>
    <linearGradient id="huceBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="65%" stop-color="#f8fafc"/>
      <stop offset="100%" stop-color="#eef2f7"/>
    </linearGradient>
    <clipPath id="huceClip">
      <rect width="856" height="540" rx="26"/>
    </clipPath>
  </defs>

  <g clip-path="url(#huceClip)">
    <rect width="856" height="540" fill="url(#huceBg)"/>

    <!-- Họa tiết nền hiện đại siêu nhạt -->
    <circle cx="770" cy="480" r="180" fill="#e2e8f0" opacity="0.32"/>
    <circle cx="90" cy="60" r="110" fill="#dbeafe" opacity="0.28"/>

    <!-- Khu vực đầu thẻ bên trái: Logo ĐHSP + Tên trường + THẺ SINH VIÊN -->
    <g transform="translate(76, 74)">
      <circle r="44" fill="#ffffff" stroke="#1e4e9b" stroke-width="3"/>
      <circle r="35" fill="none" stroke="#1e4e9b" stroke-width="1.4" stroke-dasharray="3 2"/>
      <polygon points="0,-18 15,8 -15,8" fill="#c93b3b" opacity="0.9"/>
      <rect x="-12" y="8" width="24" height="8" rx="2" fill="#1e4e9b"/>
      <text x="0" y="30" text-anchor="middle" font-family="Arial, sans-serif" font-size="8" font-weight="bold" fill="#1e4e9b">ĐHSP HUẾ</text>
    </g>

    <g transform="translate(142, 54)" font-family="Arial, Helvetica, sans-serif">
      <text x="0" y="0" font-size="18" font-weight="bold" fill="#334155" letter-spacing="0.8">ĐẠI HỌC HUẾ</text>
      <text x="0" y="28" font-size="22" font-weight="bold" fill="#1e3a5f" letter-spacing="0.4">TRƯỜNG ĐẠI HỌC SƯ PHẠM</text>
      <text x="0" y="68" font-size="34" font-weight="900" fill="#1e3a5f" letter-spacing="1.4">THẺ SINH VIÊN</text>
    </g>

    <!-- Dải nhấn dọc tinh tế bên trái -->
    <rect x="0" y="140" width="10" height="270" rx="5" fill="#1e4e9b"/>

    <!-- Chip thẻ thông minh vàng đồng + Biểu tượng contactless NFC -->
    ${renderEmvChipSvg(44, 174, 'gold')}
    ${renderContactlessSvg(136, 185, '#64748b')}

    <!-- Dấu tam giác nhỏ định hướng -->
    <polygon points="16,204 32,193 32,215" fill="#64748b"/>

    <!-- Khối thông tin sinh viên ở giữa-trái -->
    <g transform="translate(44, 276)" font-family="Arial, Helvetica, sans-serif" font-size="21">
      <text x="0" y="0" font-weight="bold" fill="#1e293b">Họ tên: <tspan font-size="24" fill="#0f172a">${escapeXml(fullName)}</tspan></text>
      <text x="0" y="38" font-weight="bold" fill="#334155">Ngày sinh: <tspan fill="#0f172a">${escapeXml(dob)}</tspan></text>
      <text x="0" y="76" font-weight="bold" fill="#334155">Khóa học: <tspan fill="#0f172a">${escapeXml(validRange)}</tspan></text>
      <text x="0" y="114" font-weight="bold" fill="#334155">Ngành học: <tspan fill="#0f172a">${escapeXml(major)}</tspan></text>
      <text x="0" y="152" font-weight="bold" fill="#334155">Mã sinh viên: <tspan font-family="'Courier New', monospace" font-size="23" fill="#1e4e9b">${escapeXml(studentCode)}</tspan></text>
    </g>

    <!-- Ảnh chân dung nền xanh dương ở góc phải -->
    ${renderStudentIdPortrait({
      x: 616,
      y: 44,
      w: 196,
      h: 252,
      bgColor: '#2473be',
      borderColor: '#bfdbfe',
      avatarStyle,
    })}

    <!-- Khối hiệu lực & mã vạch định danh ở góc dưới phải -->
    <g transform="translate(616, 324)" font-family="Arial, Helvetica, sans-serif">
      <text x="0" y="14" font-size="13" font-weight="bold" fill="#64748b">HIỆU LỰC THẺ</text>
      <text x="0" y="42" font-size="22" font-weight="bold" fill="#1e293b">09/${escapeXml(yStart.slice(-2))}  —  06/${escapeXml(yEnd.slice(-2))}</text>
    </g>

    ${renderBarcodeSvg(studentCode, 608, 392, 208, 48, '#334155')}

    <!-- Dải chân thẻ thanh lịch -->
    <rect y="468" width="856" height="72" fill="#f1f5f9"/>
    <line x1="0" y1="468" x2="856" y2="468" stroke="#e2e8f0" stroke-width="2"/>
    <text x="44" y="512" font-family="'Courier New', monospace" font-size="22" font-weight="bold" fill="#1e3a5f" letter-spacing="1.5">HUCE • ${escapeXml(studentCode)}</text>
    <text x="812" y="510" text-anchor="end" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#475569">ĐẠI HỌC SƯ PHẠM - ĐH HUẾ</text>
  </g>
  <rect width="856" height="540" rx="26" fill="none" stroke="#cbd5e1" stroke-width="2"/>
</svg>`;
}

/**
 * 3. KHUÔN MẪU TRƯỜNG ĐẠI HỌC KINH TẾ – ĐẠI HỌC HUẾ
 * Nền trắng chuyển xanh ngọc nhạt, tiêu đề góc trái ĐẠI HỌC HUẾ / TRƯỜNG ĐẠI HỌC KINH TẾ,
 * chip thẻ bên trái, ảnh chân dung bên phải, thông tin MSSV/Khóa/Khoa/Lớp & mã vạch bên dưới.
 */
function buildHceCard({ fullName, dob, className, faculty, cohort, studentCode, avatarStyle }) {
  const validRange = cohort || '2022-2026';
  const [yStart = '2022', yEnd = '2026'] = validRange.split('-');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="856" height="540" viewBox="0 0 856 540">
  <defs>
    <linearGradient id="hceBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f7fcfc"/>
      <stop offset="55%" stop-color="#eaf6f5"/>
      <stop offset="100%" stop-color="#d9efec"/>
    </linearGradient>
    <clipPath id="hceClip">
      <rect width="856" height="540" rx="26"/>
    </clipPath>
  </defs>

  <g clip-path="url(#hceClip)">
    <rect width="856" height="540" fill="url(#hceBg)"/>

    <!-- Thanh tiêu đề trên cùng -->
    <g transform="translate(56, 56)">
      <circle r="30" fill="#0f4c75" stroke="#1b7f79" stroke-width="3"/>
      <circle r="21" fill="none" stroke="#a7f3d0" stroke-width="2"/>
      <text x="0" y="5" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#ffffff">HCE</text>
    </g>

    <text x="102" y="48" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="bold" fill="#0f3d56">ĐẠI HỌC HUẾ</text>
    <text x="102" y="76" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="bold" fill="#0f3d56">TRƯỜNG ĐẠI HỌC KINH TẾ</text>

    <!-- Biểu tượng học thuật xanh ngọc góc trên phải -->
    <g transform="translate(650, 32)">
      <rect width="166" height="44" rx="10" fill="#0f766e" opacity="0.1"/>
      <text x="83" y="29" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="19" font-weight="900" fill="#0f766e" letter-spacing="0.6">HCE • HUẾ</text>
    </g>

    <!-- Đường kẻ ngang mảnh đặc trưng -->
    <line x1="20" y1="106" x2="836" y2="106" stroke="#1e3a5f" stroke-width="3"/>

    <!-- Mũi tên xanh lá & Chip thẻ bạc bên trái -->
    <polygon points="36,200 58,184 58,216" fill="#15803d"/>
    ${renderEmvChipSvg(78, 168, 'silver')}

    <!-- Tiêu đề THẺ SINH VIÊN & Hiệu lực ở giữa -->
    <text x="394" y="158" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="33" font-weight="900" fill="#1e3a5f" letter-spacing="1.2">THẺ SINH VIÊN</text>
    <text x="394" y="198" text-anchor="middle" font-family="'Courier New', monospace" font-size="21" font-weight="bold" fill="#334155">HCE ID • ${escapeXml(studentCode)}</text>
    <text x="394" y="232" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="bold" fill="#475569">
      Hiệu lực: 09/${escapeXml(yStart.slice(-2))}    06/${escapeXml(yEnd.slice(-2))}
    </text>

    <!-- Ảnh chân dung bên phải -->
    ${renderStudentIdPortrait({
      x: 616,
      y: 122,
      w: 186,
      h: 234,
      bgColor: '#2c4d8a',
      borderColor: '#94a3b8',
      avatarStyle,
    })}

    <!-- Họ tên & Thông tin chi tiết góc dưới trái -->
    <text x="44" y="318" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="900" fill="#0f2942">${escapeXml(fullName.toUpperCase())}</text>

    <g font-family="Arial, Helvetica, sans-serif" font-size="18.5" font-weight="bold">
      <text x="44" y="356" fill="#475569">NGÀY SINH:</text>
      <text x="178" y="356" fill="#0f172a">${escapeXml(dob)}</text>

      <text x="44" y="390" fill="#475569">MSSV:</text>
      <text x="178" y="390" font-family="'Courier New', monospace" font-size="20" fill="#0f3d56">${escapeXml(studentCode)}</text>

      <text x="44" y="424" fill="#475569">KHÓA:</text>
      <text x="178" y="424" fill="#0f172a">${escapeXml(validRange)}</text>

      <text x="44" y="458" fill="#475569">KHOA:</text>
      <text x="178" y="458" fill="#0f172a">${escapeXml(faculty.toUpperCase())}</text>

      <text x="44" y="492" fill="#475569">LỚP:</text>
      <text x="178" y="492" fill="#0f172a">${escapeXml(className.toUpperCase())}</text>
    </g>

    <!-- Mã vạch mô phỏng bên dưới ảnh chân dung -->
    ${renderBarcodeSvg(studentCode, 548, 376, 258, 76, '#1e293b')}
    <text x="677" y="486" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="900" fill="#1d4ed8" letter-spacing="1">HUE<tspan fill="#0d9488">EDU</tspan></text>
  </g>
  <rect width="856" height="540" rx="26" fill="none" stroke="#99d5cf" stroke-width="2"/>
</svg>`;
}

/**
 * 4. KHUÔN MẪU TRƯỜNG ĐẠI HỌC KHOA HỌC – ĐẠI HỌC HUẾ
 * Thanh trên nền trắng chữ xanh dương, phần thân nền xanh dương đậm chuyển sắc chữ trắng,
 * chip thẻ vàng + NFC phía trên ảnh chân dung bên trái, thông tin bên phải, dải màu sắc hiện đại ở đáy.
 */
function buildHuscCard({ fullName, dob, className, cohort, studentCode, avatarStyle }) {
  const validRange = cohort || '2022-2026';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="856" height="540" viewBox="0 0 856 540">
  <defs>
    <linearGradient id="huscTop" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#eaf4ff"/>
    </linearGradient>
    <linearGradient id="huscBody" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#17499f"/>
      <stop offset="55%" stop-color="#1d56b8"/>
      <stop offset="100%" stop-color="#103275"/>
    </linearGradient>
    <clipPath id="huscClip">
      <rect width="856" height="540" rx="26"/>
    </clipPath>
  </defs>

  <g clip-path="url(#huscClip)">
    <!-- Thanh trên nền trắng chữ xanh dương -->
    <rect width="856" height="124" fill="url(#huscTop)"/>

    <!-- Logo khiên ĐH Khoa học bên trái -->
    <g transform="translate(56, 18)">
      <path d="M6 0 L76 0 L80 50 Q41 92 2 50 Z" fill="#15479c" stroke="#0d3578" stroke-width="2"/>
      <path d="M22 22 L60 22 L60 32 L34 32 L34 40 L58 40 L58 58 Q41 70 24 58 L24 48 L48 48 L48 44 L22 44 Z" fill="#ffffff"/>
    </g>

    <line x1="176" y1="24" x2="176" y2="102" stroke="#60a5fa" stroke-width="2.5"/>

    <text x="206" y="54" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="bold" fill="#15479c" letter-spacing="0.8">ĐẠI HỌC HUẾ</text>
    <text x="206" y="96" font-family="Arial, Helvetica, sans-serif" font-size="31" font-weight="900" fill="#15479c" letter-spacing="0.5">TRƯỜNG ĐẠI HỌC KHOA HỌC</text>

    <!-- Thân thẻ nền xanh dương đậm chuyển sắc -->
    <rect y="124" width="856" height="416" fill="url(#huscBody)"/>

    <!-- Hình mờ logo khiên ĐHKH bên phải -->
    <g transform="translate(604, 178)" opacity="0.13">
      <path d="M12 0 L176 0 L186 116 Q94 214 2 116 Z" fill="none" stroke="#ffffff" stroke-width="6"/>
      <path d="M48 52 L140 52 L140 76 L76 76 L76 96 L136 96 L136 138 Q94 166 52 138 L52 114 L112 114 L112 104 L48 104 Z" fill="#ffffff"/>
    </g>

    <!-- Chip thẻ vàng + NFC phía trên ảnh chân dung bên trái -->
    ${renderEmvChipSvg(52, 152, 'gold')}
    ${renderContactlessSvg(144, 164, '#ffffff')}

    <!-- Ảnh chân dung bên trái -->
    ${renderStudentIdPortrait({
      x: 44,
      y: 236,
      w: 170,
      h: 222,
      bgColor: '#2579e4',
      borderColor: '#93c5fd',
      avatarStyle,
    })}

    <!-- Thông tin sinh viên chữ trắng bên phải -->
    <text x="252" y="182" font-family="Arial, Helvetica, sans-serif" font-size="32" font-weight="900" fill="#ffffff" letter-spacing="1">THẺ SINH VIÊN</text>

    <g font-family="Arial, Helvetica, sans-serif" font-size="21" fill="#ffffff">
      <text x="252" y="232" fill="#dbeafe">Họ &amp; tên</text>
      <text x="372" y="232" fill="#dbeafe">:</text>
      <text x="390" y="232" font-size="24" font-weight="900" fill="#ffffff">${escapeXml(fullName.toUpperCase())}</text>

      <text x="252" y="274" fill="#dbeafe">Ngày sinh</text>
      <text x="372" y="274" fill="#dbeafe">:</text>
      <text x="390" y="274" font-weight="bold">${escapeXml(dob)}</text>

      <text x="252" y="316" fill="#dbeafe">Lớp</text>
      <text x="372" y="316" fill="#dbeafe">:</text>
      <text x="390" y="316" font-weight="bold">${escapeXml(className.toUpperCase())}</text>

      <text x="252" y="358" fill="#dbeafe">Khóa học</text>
      <text x="372" y="358" fill="#dbeafe">:</text>
      <text x="390" y="358" font-weight="bold">${escapeXml(validRange)}</text>

      <text x="252" y="400" fill="#dbeafe">Mã SV</text>
      <text x="372" y="400" fill="#dbeafe">:</text>
      <text x="390" y="400" font-family="'Courier New', monospace" font-size="24" font-weight="bold" fill="#fde68a">${escapeXml(studentCode)}</text>
    </g>

    <!-- Dải mã vạch mô phỏng gọn gàng góc dưới phải -->
    <rect x="252" y="424" width="290" height="50" rx="6" fill="#ffffff" opacity="0.95"/>
    ${renderBarcodeSvg(studentCode, 264, 431, 266, 36, '#0f172a')}
    <text x="812" y="458" text-anchor="end" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#bfdbfe">HUSC • HUE UNIVERSITY</text>

    <!-- Dải màu sắc chân thẻ đặc trưng ĐHKH -->
    <polygon points="0,506 340,506 310,540 0,540" fill="#0ea5e9"/>
    <polygon points="310,540 340,506 600,506 565,540" fill="#1d4ed8"/>
    <polygon points="565,540 600,506 856,506 856,540" fill="#dc2626"/>
  </g>
  <rect width="856" height="540" rx="26" fill="none" stroke="#1e3a8a" stroke-width="2"/>
</svg>`;
}

/**
 * 5. KHUÔN MẪU TRƯỜNG ĐẠI HỌC Y DƯỢC – ĐẠI HỌC HUẾ
 * Thanh trên xanh dương đậm chữ trắng, phần thân nền vàng tươi đặc trưng tiêu đề đen THẺ SINH VIÊN,
 * ảnh chân dung bên trái, thông tin bên phải, dải đáy xanh đậm ghi MSSV + mã vạch mô phỏng.
 */
function buildHueumpCard({ fullName, dob, major, cohort, studentCode, avatarStyle }) {
  const validRange = cohort || '2022-2028';
  const startYr = validRange.split('-')[0]?.slice(-2) || '22';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="856" height="540" viewBox="0 0 856 540">
  <defs>
    <linearGradient id="umpNavy" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#132c68"/>
      <stop offset="100%" stop-color="#1d3f8f"/>
    </linearGradient>
    <linearGradient id="umpYellow" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f7ee36"/>
      <stop offset="100%" stop-color="#ece222"/>
    </linearGradient>
    <clipPath id="umpClip">
      <rect width="856" height="540" rx="26"/>
    </clipPath>
  </defs>

  <g clip-path="url(#umpClip)">
    <!-- Thanh trên xanh dương đậm -->
    <rect width="856" height="114" fill="url(#umpNavy)"/>

    <!-- Logo tròn ĐH Y Dược bên trái -->
    <g transform="translate(116, 57)">
      <circle r="44" fill="#ffffff" stroke="#93c5fd" stroke-width="2.5"/>
      <circle r="36" fill="none" stroke="#132c68" stroke-width="1.5"/>
      <rect x="-7" y="-22" width="14" height="44" rx="2" fill="#1d3f8f"/>
      <rect x="-22" y="-7" width="44" height="14" rx="2" fill="#1d3f8f"/>
      <circle r="6" fill="#f7ee36"/>
    </g>

    <text x="515" y="48" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="25" font-weight="bold" fill="#ffffff" letter-spacing="1">ĐẠI HỌC HUẾ</text>
    <text x="515" y="92" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="bold" fill="#ffffff" letter-spacing="0.6">TRƯỜNG ĐẠI HỌC Y DƯỢC</text>

    <!-- Thân nền vàng tươi đặc trưng -->
    <rect y="114" width="856" height="308" fill="url(#umpYellow)"/>

    <!-- Mũi tên xanh đậm cạnh ảnh -->
    <polygon points="18,266 36,252 36,280" fill="#132c68"/>

    <!-- Ảnh chân dung bên trái -->
    ${renderStudentIdPortrait({
      x: 52,
      y: 146,
      w: 174,
      h: 228,
      bgColor: '#1b4f94',
      borderColor: '#132c68',
      avatarStyle,
    })}

    <!-- Tiêu đề đen THẺ SINH VIÊN & Thông tin bên phải -->
    <text x="530" y="168" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="35" font-weight="900" fill="#111827" letter-spacing="1">THẺ SINH VIÊN</text>
    <text x="530" y="212" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="27" font-weight="900" fill="#111827">${escapeXml(fullName.toUpperCase())}</text>

    <g font-family="Arial, Helvetica, sans-serif" font-size="20.5" fill="#111827">
      <text x="256" y="256">Ngày sinh:</text>
      <text x="394" y="256" font-weight="bold">${escapeXml(dob)}</text>

      <text x="256" y="294">Ngành học:</text>
      <text x="394" y="294" font-weight="bold">${escapeXml(major.toUpperCase())}</text>

      <text x="256" y="332">Khóa học:</text>
      <text x="394" y="332" font-weight="bold">${escapeXml(validRange)}</text>

      <text x="256" y="370">Loại hình đào tạo:</text>
      <text x="454" y="370" font-weight="bold">Chính quy</text>
    </g>

    <!-- Dải đáy xanh đậm ghi MSSV + mã vạch mô phỏng -->
    <rect y="422" width="856" height="118" fill="url(#umpNavy)"/>

    <text x="48" y="452" font-family="Georgia, 'Times New Roman', serif" font-size="20" font-weight="bold" fill="#ffffff">
      MSSV: <tspan font-family="'Courier New', monospace" font-size="22" fill="#fde68a">${escapeXml(studentCode)}</tspan>
    </text>

    <rect x="34" y="464" width="356" height="58" rx="4" fill="#ffffff"/>
    ${renderBarcodeSvg(studentCode, 46, 471, 332, 44, '#0f172a')}

    <text x="444" y="464" font-family="'Courier New', monospace" font-size="23" font-weight="bold" fill="#ffffff">HUEUMP • ${escapeXml(studentCode)}</text>
    <text x="444" y="498" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#93c5fd">VALID FROM</text>
    <text x="546" y="502" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#ffffff">09/${escapeXml(startYr)}</text>
    <text x="812" y="502" text-anchor="end" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#fde68a">ĐH Y DƯỢC - ĐH HUẾ</text>
  </g>
  <rect width="856" height="540" rx="26" fill="none" stroke="#132c68" stroke-width="2"/>
</svg>`;
}

function generateHueStudentCardSvg(cardData) {
  const template = resolveCollegeTemplate(cardData.university);
  switch (template) {
    case 'HUCFL':
      return buildHucflCard(cardData);
    case 'HUCE':
      return buildHuceCard(cardData);
    case 'HCE':
      return buildHceCard(cardData);
    case 'HUEUMP':
      return buildHueumpCard(cardData);
    case 'HUSC':
    default:
      return buildHuscCard(cardData);
  }
}

module.exports = {
  generateHueStudentCardSvg,
  resolveCollegeTemplate,
};
