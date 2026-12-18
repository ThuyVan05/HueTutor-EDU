const prisma = require('../config/prisma');
const { checkStudentProfileComplete } = require('../utils/studentProfile.util');

async function getMyStudentProfile(req, res, next) {
  try {
    let profile = await prisma.studentProfile.findUnique({
      where: { user_id: req.user.id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            full_name: true,
            phone: true,
            role: true,
            created_at: true,
          },
        },
      },
    });

    if (!profile) {
      profile = await prisma.studentProfile.create({
        data: {
          user_id: req.user.id,
          ward: null,
          address: '',
          student_grade: null,
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              full_name: true,
              phone: true,
              role: true,
              created_at: true,
            },
          },
        },
      });
    }

    const [openRequests, activeClasses, trialClasses, pendingAttendances, confirmedAttendances] =
      await Promise.all([
        prisma.tutoringRequest.count({ where: { student_id: profile.id, status: 'OPEN' } }),
        prisma.class.count({ where: { student_id: profile.id, status: 'ACTIVE' } }),
        prisma.class.count({ where: { student_id: profile.id, status: 'TRIAL' } }),
        prisma.attendanceLog.count({
          where: { class: { student_id: profile.id }, status: 'PENDING_CONFIRM' },
        }),
        prisma.attendanceLog.findMany({
          where: { class: { student_id: profile.id }, status: 'CONFIRMED' },
          include: { class: { select: { rate_per_session: true } } },
        }),
      ]);

    const totalConfirmedTuition = confirmedAttendances
      .filter((log) => !log.is_trial)
      .reduce((sum, log) => sum + (log.class.rate_per_session || 0), 0);

    return res.json({
      success: true,
      data: {
        ...profile,
        isProfileComplete: checkStudentProfileComplete(profile.user, profile),
        stats: {
          open_requests: openRequests,
          active_classes: activeClasses,
          trial_classes: trialClasses,
          pending_attendances: pendingAttendances,
          confirmed_sessions: confirmedAttendances.length,
          total_confirmed_tuition: totalConfirmedTuition,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateMyStudentProfile(req, res, next) {
  try {
    const {
      full_name,
      phone,
      ward,
      district_ward,
      address,
      address_detail,
      student_grade,
      grade_level,
      school_name,
      learning_goal,
    } = req.body || {};

    const resolvedWard = ward !== undefined ? ward : district_ward;
    const resolvedAddress = address !== undefined ? address : address_detail;
    const resolvedGrade = student_grade !== undefined ? student_grade : grade_level;

    if (full_name || phone !== undefined) {
      await prisma.user.update({
        where: { id: req.user.id },
        data: {
          ...(full_name ? { full_name: String(full_name).trim() } : {}),
          ...(phone !== undefined ? { phone: phone ? String(phone).trim() : null } : {}),
        },
      });
    }

    const updated = await prisma.studentProfile.upsert({
      where: { user_id: req.user.id },
      update: {
        ...(resolvedWard !== undefined
          ? { ward: resolvedWard ? String(resolvedWard).trim() : null }
          : {}),
        ...(resolvedAddress !== undefined
          ? { address: resolvedAddress ? String(resolvedAddress).trim() : '' }
          : {}),
        ...(resolvedGrade !== undefined
          ? { student_grade: resolvedGrade ? String(resolvedGrade).trim() : null }
          : {}),
        ...(school_name !== undefined
          ? { school_name: school_name ? String(school_name).trim() : null }
          : {}),
        ...(learning_goal !== undefined
          ? { learning_goal: learning_goal ? String(learning_goal).trim() : null }
          : {}),
      },
      create: {
        user_id: req.user.id,
        ward: resolvedWard ? String(resolvedWard).trim() : null,
        address: resolvedAddress ? String(resolvedAddress).trim() : '',
        student_grade: resolvedGrade ? String(resolvedGrade).trim() : null,
        school_name: school_name ? String(school_name).trim() : null,
        learning_goal: learning_goal ? String(learning_goal).trim() : null,
      },
      include: {
        user: {
          select: { id: true, email: true, full_name: true, phone: true, role: true },
        },
      },
    });

    const isProfileComplete = checkStudentProfileComplete(updated.user, updated);

    return res.json({
      success: true,
      message: isProfileComplete
        ? 'Đã cập nhật đầy đủ hồ sơ học sinh! Bạn có thể bắt đầu tìm kiếm gia sư ngay.'
        : 'Đã lưu thông tin hồ sơ học sinh.',
      data: {
        ...updated,
        isProfileComplete,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMyStudentProfile,
  updateMyStudentProfile,
};
