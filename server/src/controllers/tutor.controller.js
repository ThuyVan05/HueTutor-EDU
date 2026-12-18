const path = require('path');
const fs = require('fs');
const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');
const { PRIMARY_SUBJECTS, OTHER_SUBJECTS_LABEL, SHIFT_TYPES } = require('../config/constants');
const { calculateCompatibilityScore } = require('../services/matching.service');
const { notifyAdmins } = require('../services/notification.service');
const { PRIVATE_CARDS_DIR, AVATARS_DIR } = require('../middlewares/upload.middleware');

async function listTutors(req, res, next) {
  try {
    const {
      subject,
      grade_level,
      ward,
      day_of_week,
      shift,
      verified_only,
      search,
      max_rate,
    } = req.query;

    const where = {
      verification_status: 'VERIFIED',
      user: { is_active: true },
    };

    if (subject) {
      if (subject === OTHER_SUBJECTS_LABEL) {
        const matchedRows = await prisma.$queryRaw(
          Prisma.sql`
            SELECT id FROM tutor_profiles
            WHERE EXISTS (
              SELECT 1 FROM unnest(subjects) AS s
              WHERE s NOT IN (${Prisma.join(PRIMARY_SUBJECTS)})
            )
          `
        );
        const matchedIds = matchedRows.map((row) => row.id);
        where.id = { in: matchedIds };
      } else {
        where.subjects = { has: subject };
      }
    }

    if (grade_level) {
      where.grade_levels = { has: grade_level };
    }

    if (ward) {
      where.wards = { has: ward };
    }

    if (max_rate && !Number.isNaN(Number(max_rate))) {
      where.hourly_rate = { lte: Number(max_rate) };
    }

    if (day_of_week || shift) {
      where.availability_schedules = {
        some: {
          ...(day_of_week ? { day_of_week: Number(day_of_week) } : {}),
          ...(shift ? { shift } : {}),
        },
      };
    }

    if (search && search.trim()) {
      const keyword = search.trim();
      where.OR = [
        { user: { full_name: { contains: keyword, mode: 'insensitive' } } },
        { university: { contains: keyword, mode: 'insensitive' } },
        { major: { contains: keyword, mode: 'insensitive' } },
        { bio: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    const tutors = await prisma.tutorProfile.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            full_name: true,
            email: true,
            phone: true,
            is_active: true,
            created_at: true,
            reviews_received: {
              where: { is_hidden: false },
              select: { id: true, rating: true },
            },
          },
        },
        availability_schedules: {
          orderBy: [{ day_of_week: 'asc' }, { shift: 'asc' }],
        },
        _count: {
          select: { classes: true },
        },
      },
    });

    // Nếu người dùng đã đăng nhập là Học sinh và không chọn bộ lọc phường/cấp học, ưu tiên dùng hồ sơ học sinh để tính tương thích cá nhân hóa
    const defaultWard = !ward && req.user?.student_profile?.ward ? req.user.student_profile.ward : ward;
    const defaultGrade =
      !grade_level && req.user?.student_profile?.student_grade
        ? req.user.student_profile.student_grade
        : grade_level;

    const criteria = {
      subject: subject || null,
      grade_level: defaultGrade || null,
      ward: defaultWard || null,
      day_of_week: day_of_week ? Number(day_of_week) : null,
      shift: shift || null,
      offered_rate: max_rate ? Number(max_rate) : null,
    };

    const enriched = tutors
      .map((tutor) => {
        const { compatibility_score, match_reasons } = calculateCompatibilityScore(tutor, criteria);
        const reviews = tutor.user.reviews_received || [];
        const totalReviews = reviews.length;
        const ratingAvg =
          totalReviews > 0
            ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1))
            : 0;
        return {
          id: tutor.id,
          user_id: tutor.user_id,
          full_name: tutor.user.full_name,
          student_code: tutor.student_code,
          university: tutor.university,
          major: tutor.major,
          subjects: tutor.subjects,
          grade_levels: tutor.grade_levels,
          wards: tutor.wards,
          hourly_rate: tutor.hourly_rate,
          bio: tutor.bio,
          avatar_url: tutor.avatar_url,
          verification_status: tutor.verification_status,
          reputation_score: ratingAvg,
          rating_avg: ratingAvg,
          review_count: totalReviews,
          total_reviews: totalReviews,
          classes_count: tutor._count.classes,
          availability_schedules: tutor.availability_schedules,
          compatibility_score,
          match_reasons,
        };
      })
      .sort((a, b) => {
        // Ưu tiên gia sư đã xác thực & điểm tương thích cao nhất
        if (b.compatibility_score !== a.compatibility_score) {
          return b.compatibility_score - a.compatibility_score;
        }
        return b.reputation_score - a.reputation_score;
      });

    return res.json({
      success: true,
      data: enriched,
    });
  } catch (err) {
    next(err);
  }
}

async function getTutorById(req, res, next) {
  try {
    const tutorId = Number(req.params.id);
    if (Number.isNaN(tutorId)) {
      return res.status(400).json({ success: false, message: 'ID gia sư không hợp lệ.' });
    }

    const tutor = await prisma.tutorProfile.findUnique({
      where: { id: tutorId },
      include: {
        user: {
          select: {
            id: true,
            full_name: true,
            email: true,
            phone: true,
            is_active: true,
            created_at: true,
            reviews_received: {
              where: { is_hidden: false },
              orderBy: { created_at: 'desc' },
              include: {
                reviewer: {
                  select: { id: true, full_name: true, role: true },
                },
                class: {
                  select: { subject: true, grade_level: true },
                },
              },
            },
          },
        },
        availability_schedules: {
          orderBy: [{ day_of_week: 'asc' }, { shift: 'asc' }],
        },
        _count: {
          select: { classes: true },
        },
      },
    });

    if (!tutor) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy hồ sơ gia sư.' });
    }

    const isOwnerOrAdmin =
      req.user?.role === 'ADMIN' || (req.user && req.user.id === tutor.user_id);

    if (!isOwnerOrAdmin && (tutor.verification_status !== 'VERIFIED' || !tutor.user.is_active)) {
      return res.status(403).json({
        success: false,
        message: 'Hồ sơ gia sư này chưa hoàn tất xác thực 3 lớp nên chưa hiển thị công khai.',
      });
    }

    const criteria = {
      ward: req.user?.student_profile?.ward || null,
      grade_level: req.user?.student_profile?.student_grade || null,
    };
    const { compatibility_score, match_reasons } = calculateCompatibilityScore(tutor, criteria);
    const visibleReviews = tutor.user.reviews_received || [];
    const totalReviews = visibleReviews.length;
    const ratingAvg =
      totalReviews > 0
        ? Number((visibleReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1))
        : 0;

    return res.json({
      success: true,
      data: {
        id: tutor.id,
        user_id: tutor.user_id,
        full_name: tutor.user.full_name,
        phone: tutor.user.phone,
        student_code: tutor.student_code,
        student_email: tutor.student_email,
        university: tutor.university,
        major: tutor.major,
        subjects: tutor.subjects,
        grade_levels: tutor.grade_levels,
        wards: tutor.wards,
        hourly_rate: tutor.hourly_rate,
        bio: tutor.bio,
        avatar_url: tutor.avatar_url,
        verification_status: tutor.verification_status,
        reputation_score: ratingAvg,
        rating_avg: ratingAvg,
        review_count: totalReviews,
        total_reviews: totalReviews,
        classes_count: tutor._count.classes,
        availability_schedules: tutor.availability_schedules,
        reviews: visibleReviews,
        compatibility_score,
        match_reasons,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getMyTutorProfile(req, res, next) {
  try {
    let profile = await prisma.tutorProfile.findUnique({
      where: { user_id: req.user.id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            google_id: true,
            full_name: true,
            phone: true,
            role: true,
            created_at: true,
          },
        },
        availability_schedules: {
          orderBy: [{ day_of_week: 'asc' }, { shift: 'asc' }],
        },
      },
    });

    if (!profile) {
      profile = await prisma.tutorProfile.create({
        data: { user_id: req.user.id },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              google_id: true,
              full_name: true,
              phone: true,
              role: true,
              created_at: true,
            },
          },
          availability_schedules: true,
        },
      });
    }

    const [activeClassesCount, trialClassesCount, confirmedLogs, openRequestsCount] = await Promise.all([
      prisma.class.count({ where: { tutor_id: profile.id, status: 'ACTIVE' } }),
      prisma.class.count({ where: { tutor_id: profile.id, status: 'TRIAL' } }),
      prisma.attendanceLog.findMany({
        where: { class: { tutor_id: profile.id }, status: 'CONFIRMED' },
        include: { class: { select: { rate_per_session: true } } },
      }),
      prisma.tutoringRequest.count({ where: { status: 'OPEN' } }),
    ]);

    const estimatedEarnings = confirmedLogs
      .filter((log) => !log.is_trial)
      .reduce((sum, log) => sum + (log.class.rate_per_session || 0), 0);

    const { google_id: rawGoogleId, ...safeUser } = profile.user || {};

    return res.json({
      success: true,
      data: {
        ...profile,
        user: safeUser,
        is_google_linked: Boolean(rawGoogleId),
        has_student_card: Boolean(profile.student_card_url),
        stats: {
          active_classes: activeClassesCount,
          trial_classes: trialClassesCount,
          confirmed_sessions: confirmedLogs.length,
          estimated_earnings: estimatedEarnings,
          open_requests: openRequestsCount,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateMyTutorProfile(req, res, next) {
  try {
    const {
      full_name,
      phone,
      student_code,
      student_email,
      university,
      major,
      subjects,
      grade_levels,
      wards,
      hourly_rate,
      bio,
      avatar_url,
    } = req.body;

    if (student_email && student_email.trim() && !student_email.trim().toLowerCase().endsWith('.edu.vn')) {
      return res.status(400).json({
        success: false,
        message: 'Email sinh viên Đại học Huế phải có đuôi .edu.vn (ví dụ: mssv@dhsphue.edu.vn hoặc @hueuni.edu.vn).',
      });
    }

    const normalizedStudentCode =
      student_code && student_code.trim() ? student_code.trim().toUpperCase() : undefined;

    if (normalizedStudentCode) {
      const existingCode = await prisma.tutorProfile.findFirst({
        where: {
          student_code: normalizedStudentCode,
          NOT: { user_id: req.user.id },
        },
      });
      if (existingCode) {
        return res.status(409).json({
          success: false,
          message: `Mã số sinh viên ${normalizedStudentCode} đã được đăng ký bởi một gia sư khác.`,
        });
      }
    }

    if (full_name || phone !== undefined) {
      await prisma.user.update({
        where: { id: req.user.id },
        data: {
          ...(full_name ? { full_name: full_name.trim() } : {}),
          ...(phone !== undefined ? { phone: phone ? phone.trim() : null } : {}),
        },
      });
    }

    const currentProfile = await prisma.tutorProfile.findUnique({
      where: { user_id: req.user.id },
    });

    // Nếu thay đổi mã số sinh viên sau khi đã duyệt hoặc bị từ chối -> chuyển lại PENDING nếu đã có thẻ
    let nextStatus = currentProfile.verification_status;
    if (
      normalizedStudentCode &&
      currentProfile.student_code &&
      normalizedStudentCode !== currentProfile.student_code &&
      currentProfile.student_card_url
    ) {
      nextStatus = 'PENDING';
    }

    const updated = await prisma.tutorProfile.update({
      where: { user_id: req.user.id },
      data: {
        ...(normalizedStudentCode !== undefined ? { student_code: normalizedStudentCode } : {}),
        ...(student_email !== undefined
          ? { student_email: student_email ? student_email.trim().toLowerCase() : null }
          : {}),
        ...(university !== undefined ? { university } : {}),
        ...(major !== undefined ? { major } : {}),
        ...(Array.isArray(subjects) ? { subjects } : {}),
        ...(Array.isArray(grade_levels) ? { grade_levels } : {}),
        ...(Array.isArray(wards) ? { wards } : {}),
        ...(hourly_rate !== undefined && !Number.isNaN(Number(hourly_rate))
          ? { hourly_rate: Math.max(50000, Number(hourly_rate)) }
          : {}),
        ...(bio !== undefined ? { bio } : {}),
        ...(avatar_url !== undefined ? { avatar_url: avatar_url ? String(avatar_url).trim() : null } : {}),
        verification_status: nextStatus,
      },
      include: {
        user: {
          select: { id: true, email: true, full_name: true, phone: true, role: true },
        },
        availability_schedules: true,
      },
    });

    return res.json({
      success: true,
      message: 'Cập nhật hồ sơ gia sư thành công.',
      data: {
        ...updated,
        has_student_card: Boolean(updated.student_card_url),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function uploadMyAvatar(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn tệp ảnh đại diện (JPG, PNG, WEBP, SVG).',
      });
    }

    const currentProfile = await prisma.tutorProfile.findUnique({
      where: { user_id: req.user.id },
    });

    if (!currentProfile) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy hồ sơ gia sư.' });
    }

    // Xóa ảnh đại diện cũ do người dùng tự tải lên trước đó (không xóa ảnh mẫu seed)
    if (
      currentProfile.avatar_url &&
      currentProfile.avatar_url.startsWith('/uploads/avatars/avatar_u')
    ) {
      const oldPath = path.join(AVATARS_DIR, path.basename(currentProfile.avatar_url));
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }

    const publicAvatarUrl = `/uploads/avatars/${req.file.filename}`;

    const updated = await prisma.tutorProfile.update({
      where: { user_id: req.user.id },
      data: { avatar_url: publicAvatarUrl },
    });

    return res.json({
      success: true,
      message: 'Cập nhật ảnh đại diện thành công!',
      data: {
        avatar_url: updated.avatar_url,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function uploadMyStudentCard(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn tệp ảnh thẻ sinh viên Đại học Huế.',
      });
    }

    const currentProfile = await prisma.tutorProfile.findUnique({
      where: { user_id: req.user.id },
    });

    if (!currentProfile) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy hồ sơ gia sư.' });
    }

    // Xóa file cũ nếu có (không xóa file mẫu bắt đầu bằng card_2)
    if (currentProfile.student_card_url && !currentProfile.student_card_url.startsWith('card_2')) {
      const oldPath = path.join(PRIVATE_CARDS_DIR, path.basename(currentProfile.student_card_url));
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }

    const studentCodeFromBody = req.body.student_code?.trim().toUpperCase();
    const studentEmailFromBody = req.body.student_email?.trim().toLowerCase();

    if (studentEmailFromBody && !studentEmailFromBody.endsWith('.edu.vn')) {
      return res.status(400).json({
        success: false,
        message: 'Email sinh viên bắt buộc phải có đuôi .edu.vn.',
      });
    }

    const updated = await prisma.tutorProfile.update({
      where: { user_id: req.user.id },
      data: {
        student_card_url: req.file.filename,
        verification_status: 'PENDING',
        reject_reason: null,
        ...(studentCodeFromBody ? { student_code: studentCodeFromBody } : {}),
        ...(studentEmailFromBody ? { student_email: studentEmailFromBody } : {}),
      },
    });

    await notifyAdmins({
      title: 'Yêu cầu xác thực thẻ sinh viên mới',
      message: `Gia sư ${req.user.full_name} (MSSV: ${updated.student_code || 'Chưa cập nhật'}) vừa tải ảnh thẻ sinh viên ĐH Huế chờ kiểm duyệt.`,
      link: '/admin/verifications',
    });

    return res.json({
      success: true,
      message: 'Tải ảnh thẻ sinh viên thành công! Hồ sơ của bạn đã chuyển sang trạng thái Chờ duyệt (PENDING).',
      data: {
        student_card_url: updated.student_card_url,
        verification_status: updated.verification_status,
        has_student_card: true,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getMyStudentCard(req, res, next) {
  try {
    const profile = await prisma.tutorProfile.findUnique({
      where: { user_id: req.user.id },
    });

    if (!profile || !profile.student_card_url) {
      return res.status(404).json({
        success: false,
        message: 'Bạn chưa tải lên ảnh thẻ sinh viên.',
      });
    }

    const safeFilename = path.basename(profile.student_card_url);
    const filePath = path.join(PRIVATE_CARDS_DIR, safeFilename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tệp ảnh thẻ sinh viên trên máy chủ.',
      });
    }

    return res.sendFile(filePath);
  } catch (err) {
    next(err);
  }
}

async function updateMySchedules(req, res, next) {
  try {
    const { schedules } = req.body;
    if (!Array.isArray(schedules)) {
      return res.status(400).json({
        success: false,
        message: 'Danh sách lịch rảnh không hợp lệ.',
      });
    }

    const profile = await prisma.tutorProfile.findUnique({
      where: { user_id: req.user.id },
    });

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy hồ sơ gia sư.' });
    }

    const validShifts = SHIFT_TYPES;
    const uniqueMap = new Map();

    for (const item of schedules) {
      const day = Number(item.day_of_week);
      const shift = String(item.shift || '').toUpperCase();
      if (day >= 2 && day <= 8 && validShifts.includes(shift)) {
        uniqueMap.set(`${day}_${shift}`, {
          tutor_id: profile.id,
          day_of_week: day,
          shift,
        });
      }
    }

    const cleanedSchedules = Array.from(uniqueMap.values());

    await prisma.$transaction([
      prisma.availabilitySchedule.deleteMany({ where: { tutor_id: profile.id } }),
      ...(cleanedSchedules.length > 0
        ? [prisma.availabilitySchedule.createMany({ data: cleanedSchedules })]
        : []),
    ]);

    const updatedSchedules = await prisma.availabilitySchedule.findMany({
      where: { tutor_id: profile.id },
      orderBy: [{ day_of_week: 'asc' }, { shift: 'asc' }],
    });

    return res.json({
      success: true,
      message: `Đã lưu ma trận lịch rảnh (${updatedSchedules.length} khung giờ).`,
      data: updatedSchedules,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listTutors,
  getTutorById,
  getMyTutorProfile,
  updateMyTutorProfile,
  uploadMyAvatar,
  uploadMyStudentCard,
  getMyStudentCard,
  updateMySchedules,
};

