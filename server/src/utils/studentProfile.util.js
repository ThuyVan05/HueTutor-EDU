const INCOMPLETE_PROFILE_MESSAGE =
  'Vui lòng cập nhật đầy đủ thông tin hồ sơ học sinh (số điện thoại, cấp lớp, phường/xã và địa chỉ cụ thể tại Huế) trước khi tìm gia sư.';

function checkStudentProfileComplete(user, studentProfile) {
  if (!user || user.role !== 'STUDENT') return true;
  const profile = studentProfile || user.student_profile;
  if (!profile) return false;

  const hasFullName = Boolean(user.full_name && String(user.full_name).trim().length >= 2);
  const hasPhone = Boolean(user.phone && String(user.phone).trim().length >= 8);
  const hasGrade = Boolean(profile.student_grade && String(profile.student_grade).trim());
  const hasWard = Boolean(profile.ward && String(profile.ward).trim());
  const hasAddress = Boolean(profile.address && String(profile.address).trim().length >= 3);

  return hasFullName && hasPhone && hasGrade && hasWard && hasAddress;
}

module.exports = {
  INCOMPLETE_PROFILE_MESSAGE,
  checkStudentProfileComplete,
};
