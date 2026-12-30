const { PRIMARY_SUBJECTS, OTHER_SUBJECTS_LABEL } = require('../config/constants');

function subjectMatches(tutorSubjects, targetSubject) {
  if (!targetSubject) return false;
  if (targetSubject === OTHER_SUBJECTS_LABEL) {
    return tutorSubjects.some((s) => !PRIMARY_SUBJECTS.includes(s));
  }
  if (!PRIMARY_SUBJECTS.includes(targetSubject)) {
    return (
      tutorSubjects.includes(targetSubject) ||
      tutorSubjects.includes(OTHER_SUBJECTS_LABEL)
    );
  }
  return tutorSubjects.includes(targetSubject);
}

/**
 * Thuật toán tính điểm tương thích (%) giữa Gia sư sinh viên ĐH Huế và Yêu cầu/Bộ lọc của Học sinh.
 * Tổng điểm tối đa = 100%:
 *  - Môn học phù hợp: 30 điểm
 *  - Khu vực phường tại TP. Huế: 25 điểm
 *  - Khối lớp THPT (Lớp 10, Lớp 11, Lớp 12): 15 điểm
 *  - Trùng khớp lịch rảnh (Ma trận 7 ngày x 3 ca): 15 điểm
 *  - Xác thực thẻ sinh viên ĐH Huế (VERIFIED): 10 điểm
 *  - Điểm uy tín (reputation_score / 5 * 5): 5 điểm
 */
function calculateCompatibilityScore(tutorProfile, criteria = {}) {
  let score = 0;
  const reasons = [];

  const tutorSubjects = Array.isArray(tutorProfile.subjects) ? tutorProfile.subjects : [];
  const tutorGrades = Array.isArray(tutorProfile.grade_levels) ? tutorProfile.grade_levels : [];
  const tutorWards = Array.isArray(tutorProfile.wards) ? tutorProfile.wards : [];
  const tutorSchedules = Array.isArray(tutorProfile.availability_schedules)
    ? tutorProfile.availability_schedules
    : [];

  // 1. Môn học (30 điểm)
  if (criteria.subject) {
    if (subjectMatches(tutorSubjects, criteria.subject)) {
      score += 30;
      reasons.push(
        criteria.subject === OTHER_SUBJECTS_LABEL
          ? 'Dạy các môn thuộc nhóm Các môn học khác'
          : `Dạy đúng môn ${criteria.subject}`
      );
    }
  } else {
    score += tutorSubjects.length >= 2 ? 26 : tutorSubjects.length === 1 ? 22 : 10;
  }

  // 2. Khu vực phường tại TP. Huế (25 điểm)
  if (criteria.ward) {
    if (tutorWards.includes(criteria.ward)) {
      score += 25;
      reasons.push(`Nhận dạy tại phường ${criteria.ward}`);
    } else if (tutorWards.length > 0) {
      score += 8;
    }
  } else {
    score += tutorWards.length >= 3 ? 22 : tutorWards.length > 0 ? 18 : 10;
  }

  // 3. Khối lớp Trung học phổ thông (Lớp 10, Lớp 11, Lớp 12) (15 điểm)
  if (criteria.grade_level) {
    const rawGrade = String(criteria.grade_level).trim();
    const normalizedGrade = rawGrade.toUpperCase();
    const targetGrade = normalizedGrade.includes('10')
      ? 'Lớp 10'
      : normalizedGrade.includes('11')
        ? 'Lớp 11'
        : normalizedGrade.includes('12')
          ? 'Lớp 12'
          : rawGrade;

    if (
      tutorGrades.includes(targetGrade) ||
      (targetGrade.toUpperCase() === 'THPT' && tutorGrades.length > 0) ||
      (tutorGrades.includes('THPT') && ['Lớp 10', 'Lớp 11', 'Lớp 12'].includes(targetGrade))
    ) {
      score += 15;
      reasons.push(`Phù hợp ${targetGrade}`);
    }
  } else {
    score += tutorGrades.length >= 2 ? 14 : tutorGrades.length === 1 ? 11 : 6;
  }

  // 4. Trùng khớp lịch rảnh (15 điểm)
  const desiredSchedules = Array.isArray(criteria.desired_schedules)
    ? criteria.desired_schedules
    : criteria.day_of_week || criteria.shift
      ? [
          {
            day_of_week: criteria.day_of_week ? Number(criteria.day_of_week) : null,
            shift: criteria.shift || null,
          },
        ]
      : [];

  if (desiredSchedules.length > 0) {
    let matchedSlots = 0;
    for (const slot of desiredSchedules) {
      const hasMatch = tutorSchedules.some((ts) => {
        const dayOk = slot.day_of_week ? Number(ts.day_of_week) === Number(slot.day_of_week) : true;
        const shiftOk = slot.shift ? ts.shift === slot.shift : true;
        return dayOk && shiftOk;
      });
      if (hasMatch) matchedSlots += 1;
    }
    const overlapRatio = matchedSlots / desiredSchedules.length;
    const schedulePoints = Math.round(overlapRatio * 15);
    score += schedulePoints;
    if (matchedSlots > 0) {
      reasons.push(`Khớp ${matchedSlots}/${desiredSchedules.length} khung giờ mong muốn`);
    }
  } else {
    const flexibility = Math.min(tutorSchedules.length, 5) / 5;
    score += Math.round(flexibility * 15);
  }

  // 5. Xác thực thẻ sinh viên ĐH Huế (10 điểm)
  if (tutorProfile.verification_status === 'VERIFIED') {
    score += 10;
    reasons.push('Đã xác thực thẻ SV ĐH Huế');
  }

  // 6. Điểm uy tín (5 điểm)
  const rep = Number(tutorProfile.reputation_score ?? 0);
  score += Math.round((Math.min(Math.max(rep, 0), 5) / 5) * 5);

  if (criteria.offered_rate && tutorProfile.hourly_rate) {
    if (tutorProfile.hourly_rate <= Number(criteria.offered_rate)) {
      reasons.push('Học phí phù hợp ngân sách');
    } else if (tutorProfile.hourly_rate > Number(criteria.offered_rate) * 1.25) {
      score = Math.max(0, score - 5);
    }
  }

  const finalScore = Math.min(100, Math.max(25, Math.round(score)));
  return {
    compatibility_score: finalScore,
    match_reasons: reasons,
  };
}

module.exports = {
  calculateCompatibilityScore,
  subjectMatches,
};
