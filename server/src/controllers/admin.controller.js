const path = require('path');
const fs = require('fs');
const prisma = require('../config/prisma');
const { PRIMARY_SUBJECTS, OTHER_SUBJECTS_LABEL, SUBJECTS } = require('../config/constants');
const { PRIVATE_CARDS_DIR } = require('../middlewares/upload.middleware');
const { createNotification } = require('../services/notification.service');
const { recalculateReputationScore } = require('./review.controller');

async function getAnalyticsDashboard(_req, res, next) {
  try {
    const [
      totalUsers,
      totalStudents,
      tutors,
      requests,
      classes,
      confirmedLogs,
      totalAttendanceCount,
      reportedReviewsCount,
      verifiedTutorsDetailed,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.studentProfile.count(),
      prisma.tutorProfile.findMany({
        select: {
          id: true,
          verification_status: true,
          university: true,
          hourly_rate: true,
          subjects: true,
        },
      }),
      prisma.tutoringRequest.findMany({
        select: {
          id: true,
          subject: true,
          ward: true,
          offered_rate: true,
          status: true,
        },
      }),
      prisma.class.findMany({
        include: {
          student: { select: { ward: true } },
          request: { select: { ward: true } },
        },
      }),
      prisma.attendanceLog.findMany({
        where: { status: 'CONFIRMED' },
        include: { class: { select: { rate_per_session: true } } },
      }),
      prisma.attendanceLog.count(),
      prisma.review.count({
        where: {
          OR: [{ report_reason: { not: null } }, { is_hidden: true }],
        },
      }),
      prisma.tutorProfile.findMany({
        where: {
          verification_status: 'VERIFIED',
          user: { is_active: true },
        },
        include: {
          user: {
            select: {
              id: true,
              full_name: true,
              reviews_received: {
                where: { is_hidden: false },
                select: { rating: true },
              },
            },
          },
          classes: {
            select: {
              id: true,
              status: true,
              attendance_logs: {
                where: { status: 'CONFIRMED' },
                select: { id: true },
              },
            },
          },
        },
      }),
    ]);

    const verifiedTutors = tutors.filter((t) => t.verification_status === 'VERIFIED').length;
    const pendingVerifications = tutors.filter((t) => t.verification_status === 'PENDING').length;
    const activeClasses = classes.filter((c) => c.status === 'ACTIVE').length;
    const completedClasses = classes.filter((c) => c.status === 'COMPLETED').length;
    const officialClasses = activeClasses + completedClasses;
    const trialClasses = classes.filter((c) => c.status === 'TRIAL').length;
    const totalConfirmedRevenue = confirmedLogs
      .filter((log) => !log.is_trial)
      .reduce((sum, log) => sum + (log.class.rate_per_session || 0), 0);

    const calcPercent = (num, den) => (den > 0 ? Math.round((num / den) * 1000) / 10 : 0);

    // 4. Chỉ số Hiệu quả & Chuyển đổi Nền tảng
    const conversionMetrics = {
      tutor_verification_rate: {
        numerator: verifiedTutors,
        denominator: tutors.length,
        percentage: calcPercent(verifiedTutors, tutors.length),
      },
      official_class_rate: {
        numerator: officialClasses,
        denominator: classes.length,
        percentage: calcPercent(officialClasses, classes.length),
      },
      attendance_confirmation_rate: {
        numerator: confirmedLogs.length,
        denominator: totalAttendanceCount,
        percentage: calcPercent(confirmedLogs.length, totalAttendanceCount),
      },
    };

    // 5. Top 5 Gia sư Tiêu biểu & Chất lượng Giảng dạy (VERIFIED)
    const topTutors = verifiedTutorsDetailed
      .map((t) => {
        const reviews = t.user?.reviews_received || [];
        const reviewCount = reviews.length;
        const avgRating =
          reviewCount > 0
            ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount) * 10) / 10
            : 0;
        const classesCount = t.classes.length;
        const confirmedSessionsCount = t.classes.reduce(
          (sum, c) => sum + (c.attendance_logs?.length || 0),
          0
        );

        return {
          tutor_id: t.id,
          full_name: t.user?.full_name || 'Gia sư ĐH Huế',
          avatar_url: t.avatar_url || null,
          university: t.university || 'Đại học Huế',
          major: t.major || '',
          subjects: t.subjects || [],
          classes_count: classesCount,
          confirmed_sessions_count: confirmedSessionsCount,
          avg_rating: avgRating,
          rating_avg: avgRating,
          review_count: reviewCount,
          total_reviews: reviewCount,
        };
      })
      .sort(
        (a, b) =>
          b.avg_rating - a.avg_rating ||
          b.confirmed_sessions_count - a.confirmed_sessions_count ||
          b.classes_count - a.classes_count ||
          b.review_count - a.review_count
      )
      .slice(0, 5)
      .map((item, idx) => ({
        rank: idx + 1,
        ...item,
      }));

    // 1. Biểu đồ cột: Thống kê nhu cầu theo đúng 5 nhóm môn chuẩn & mức học phí trung bình tại TP. Huế
    const subjectMap = new Map();
    for (const groupName of SUBJECTS) {
      subjectMap.set(groupName, {
        subject: groupName,
        requests_count: 0,
        classes_count: 0,
        total_demand: 0,
        rate_sum: 0,
        rate_count: 0,
        included_subjects: new Set(),
      });
    }

    const resolveGroup = (rawSubj) => {
      if (PRIMARY_SUBJECTS.includes(rawSubj)) return rawSubj;
      return OTHER_SUBJECTS_LABEL;
    };

    for (const r of requests) {
      const group = resolveGroup(r.subject);
      const entry = subjectMap.get(group);
      entry.requests_count += 1;
      entry.total_demand += 1;
      entry.rate_sum += r.offered_rate || 0;
      entry.rate_count += 1;
      if (group === OTHER_SUBJECTS_LABEL && r.subject && r.subject !== OTHER_SUBJECTS_LABEL) {
        entry.included_subjects.add(r.subject);
      }
    }

    for (const c of classes) {
      const group = resolveGroup(c.subject);
      const entry = subjectMap.get(group);
      entry.classes_count += 1;
      entry.total_demand += 1;
      entry.rate_sum += c.rate_per_session || 0;
      entry.rate_count += 1;
      if (group === OTHER_SUBJECTS_LABEL && c.subject && c.subject !== OTHER_SUBJECTS_LABEL) {
        entry.included_subjects.add(c.subject);
      }
    }

    const subjectStats = SUBJECTS.map((groupName) => {
      const item = subjectMap.get(groupName);
      return {
        subject: item.subject,
        requests_count: item.requests_count,
        classes_count: item.classes_count,
        total_demand: item.total_demand,
        avg_rate: item.rate_count > 0 ? Math.round(item.rate_sum / item.rate_count) : 0,
        avg_rate_k: item.rate_count > 0 ? Math.round(item.rate_sum / item.rate_count / 1000) : 0,
        included_subjects: Array.from(item.included_subjects),
      };
    });

    // 2. Biểu đồ tròn: Phân bố lớp học & nhu cầu theo khu vực phường tại TP. Huế
    const wardMap = new Map();
    for (const c of classes) {
      const ward = c.request?.ward || c.student?.ward || 'Khác';
      wardMap.set(ward, (wardMap.get(ward) || 0) + 1);
    }
    // Kết hợp thêm yêu cầu đang OPEN để phản ánh phân bố thực tế sinh động tại Huế
    for (const r of requests) {
      if (r.status === 'OPEN') {
        const ward = r.ward || 'Khác';
        wardMap.set(ward, (wardMap.get(ward) || 0) + 1);
      }
    }

    const wardDistribution = Array.from(wardMap.entries())
      .map(([ward, count]) => ({ ward, count }))
      .sort((a, b) => b.count - a.count);

    // 3. Phân bố gia sư theo trường thành viên Đại học Huế
    const uniMap = new Map();
    for (const t of tutors) {
      const uni = t.university || 'Khác';
      uniMap.set(uni, (uniMap.get(uni) || 0) + 1);
    }
    const universityDistribution = Array.from(uniMap.entries()).map(([university, count]) => ({
      university,
      count,
    }));

    return res.json({
      success: true,
      data: {
        kpis: {
          total_users: totalUsers,
          total_students: totalStudents,
          total_tutors: tutors.length,
          verified_tutors: verifiedTutors,
          pending_verifications: pendingVerifications,
          active_classes: activeClasses,
          completed_classes: completedClasses,
          trial_classes: trialClasses,
          total_classes: classes.length,
          confirmed_sessions: confirmedLogs.length,
          total_attendance_logs: totalAttendanceCount,
          total_confirmed_tuition: totalConfirmedRevenue,
          reported_reviews: reportedReviewsCount,
        },
        subject_stats: subjectStats,
        ward_distribution: wardDistribution,
        university_distribution: universityDistribution,
        conversion_metrics: conversionMetrics,
        top_tutors: topTutors,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listTutorVerifications(req, res, next) {
  try {
    const { status = 'ALL' } = req.query;
    const where = {};
    if (status && status !== 'ALL') {
      where.verification_status = status;
    }

    const tutors = await prisma.tutorProfile.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            full_name: true,
            email: true,
            google_id: true,
            phone: true,
            is_active: true,
            created_at: true,
          },
        },
      },
      orderBy: [{ verification_status: 'asc' }, { id: 'desc' }],
    });

    // Đưa PENDING lên đầu danh sách kiểm duyệt
    const priority = { PENDING: 0, REJECTED: 1, UNVERIFIED: 2, VERIFIED: 3 };
    const sorted = tutors
      .map((t) => {
        const { google_id: rawGoogleId, ...safeUser } = t.user || {};
        return {
          ...t,
          user: safeUser,
          is_google_linked: Boolean(rawGoogleId),
          has_student_card: Boolean(t.student_card_url),
        };
      })
      .sort((a, b) => (priority[a.verification_status] ?? 9) - (priority[b.verification_status] ?? 9));

    return res.json({
      success: true,
      data: sorted,
    });
  } catch (err) {
    next(err);
  }
}

async function getTutorStudentCardForAdmin(req, res, next) {
  try {
    const tutorId = Number(req.params.tutorId);
    const tutor = await prisma.tutorProfile.findUnique({
      where: { id: tutorId },
    });

    if (!tutor || !tutor.student_card_url) {
      return res.status(404).json({
        success: false,
        message: 'Gia sư chưa tải lên ảnh thẻ sinh viên.',
      });
    }

    const safeFilename = path.basename(tutor.student_card_url);
    const filePath = path.join(PRIVATE_CARDS_DIR, safeFilename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tệp ảnh thẻ sinh viên trong thư mục bảo mật.',
      });
    }

    return res.sendFile(filePath);
  } catch (err) {
    next(err);
  }
}

async function decideTutorVerification(req, res, next) {
  try {
    const tutorId = Number(req.params.tutorId);
    const { decision, reject_reason } = req.body;

    if (!['VERIFIED', 'REJECTED'].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Quyết định kiểm duyệt chỉ chấp nhận VERIFIED hoặc REJECTED.',
      });
    }

    if (decision === 'REJECTED' && (!reject_reason || !reject_reason.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập lý do từ chối xác thực thẻ sinh viên.',
      });
    }

    const tutor = await prisma.tutorProfile.findUnique({
      where: { id: tutorId },
      include: { user: true },
    });

    if (!tutor) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy hồ sơ gia sư.' });
    }

    const updated = await prisma.tutorProfile.update({
      where: { id: tutorId },
      data: {
        verification_status: decision,
        reject_reason: decision === 'REJECTED' ? reject_reason.trim() : null,
      },
      include: {
        user: { select: { id: true, full_name: true, email: true } },
      },
    });

    await createNotification({
      userId: tutor.user_id,
      title:
        decision === 'VERIFIED'
          ? 'Chúc mừng! Thẻ sinh viên ĐH Huế đã được xác thực'
          : 'Hồ sơ xác thực thẻ sinh viên bị từ chối',
      message:
        decision === 'VERIFIED'
          ? 'Huy hiệu "Gia sư Sinh viên ĐH Huế – Đã xác thực" đã hiển thị trên hồ sơ của bạn. Bạn đã có thể nhận dạy các yêu cầu từ Học sinh.'
          : `Lý do từ chối: ${reject_reason.trim()}. Vui lòng cập nhật lại ảnh thẻ sinh viên rõ nét và gửi duyệt lại.`,
      link: '/tutor/profile',
    });

    return res.json({
      success: true,
      message:
        decision === 'VERIFIED'
          ? `Đã phê duyệt xác thực thẻ sinh viên cho ${tutor.user.full_name}.`
          : `Đã từ chối hồ sơ xác thực của ${tutor.user.full_name}.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const { role, search } = req.query;
    const where = {};

    if (role && role !== 'ALL') {
      where.role = role;
    }

    if (search && search.trim()) {
      const kw = search.trim();
      where.OR = [
        { full_name: { contains: kw, mode: 'insensitive' } },
        { email: { contains: kw, mode: 'insensitive' } },
        { phone: { contains: kw, mode: 'insensitive' } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      orderBy: { created_at: 'desc' },
      select: {
        id: true,
        email: true,
        full_name: true,
        phone: true,
        role: true,
        is_active: true,
        created_at: true,
        tutor_profile: {
          select: {
            id: true,
            student_code: true,
            university: true,
            verification_status: true,
            reputation_score: true,
          },
        },
        student_profile: {
          select: {
            id: true,
            ward: true,
            student_grade: true,
            reputation_score: true,
          },
        },
      },
    });

    return res.json({
      success: true,
      data: users,
    });
  } catch (err) {
    next(err);
  }
}

async function toggleUserActive(req, res, next) {
  try {
    const userId = Number(req.params.id);
    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Không thể tự khóa tài khoản Quản trị viên đang đăng nhập.',
      });
    }

    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng.' });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { is_active: !existing.is_active },
      select: {
        id: true,
        email: true,
        full_name: true,
        role: true,
        is_active: true,
      },
    });

    return res.json({
      success: true,
      message: updated.is_active
        ? `Đã mở khóa tài khoản ${updated.full_name}.`
        : `Đã tạm khóa tài khoản ${updated.full_name}.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function listReviewsForModeration(req, res, next) {
  try {
    const { filter = 'ALL' } = req.query;
    const where = {};

    if (filter === 'REPORTED') {
      where.report_reason = { not: null };
    } else if (filter === 'HIDDEN') {
      where.is_hidden = true;
    }

    const reviews = await prisma.review.findMany({
      where,
      orderBy: { created_at: 'desc' },
      include: {
        reviewer: { select: { id: true, full_name: true, email: true, role: true } },
        reviewee: { select: { id: true, full_name: true, email: true, role: true } },
        class: { select: { id: true, subject: true, grade_level: true } },
      },
    });

    return res.json({
      success: true,
      data: reviews,
    });
  } catch (err) {
    next(err);
  }
}

async function toggleReviewVisibility(req, res, next) {
  try {
    const reviewId = Number(req.params.id);
    const { is_hidden, report_reason } = req.body;

    const existing = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đánh giá.' });
    }

    const nextHidden = typeof is_hidden === 'boolean' ? is_hidden : !existing.is_hidden;

    const updated = await prisma.review.update({
      where: { id: reviewId },
      data: {
        is_hidden: nextHidden,
        ...(report_reason !== undefined ? { report_reason } : {}),
      },
    });

    await recalculateReputationScore(existing.reviewee_id);

    return res.json({
      success: true,
      message: nextHidden
        ? 'Đã ẩn đánh giá vi phạm và tính lại điểm uy tín.'
        : 'Đã khôi phục hiển thị đánh giá và cập nhật điểm uy tín.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function listClassesForAdmin(req, res, next) {
  try {
    const { status = 'ALL' } = req.query;
    const where = {};
    if (status && status !== 'ALL') {
      where.status = status;
    }

    const [allStatuses, classes] = await Promise.all([
      prisma.class.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
      prisma.class.findMany({
        where,
        include: {
          tutor: {
            include: {
              user: {
                select: {
                  id: true,
                  full_name: true,
                  email: true,
                  phone: true,
                },
              },
            },
          },
          student: {
            include: {
              user: {
                select: {
                  id: true,
                  full_name: true,
                  email: true,
                  phone: true,
                },
              },
            },
          },
          request: {
            select: {
              id: true,
              title: true,
              ward: true,
            },
          },
          attendance_logs: {
            orderBy: [{ session_date: 'desc' }, { id: 'desc' }],
          },
          schedule_changes: {
            orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
          },
        },
        orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      }),
    ]);

    const statusCounts = {
      ALL: 0,
      TRIAL: 0,
      ACTIVE: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };
    for (const row of allStatuses) {
      statusCounts[row.status] = row._count.id;
      statusCounts.ALL += row._count.id;
    }

    const formatted = classes.map((cls) => {
      const confirmedLogs = cls.attendance_logs.filter((log) => log.status === 'CONFIRMED');
      const billableConfirmedLogs = confirmedLogs.filter((log) => !log.is_trial);
      const estimatedTotalTuition = billableConfirmedLogs.length * (cls.rate_per_session || 0);
      const pendingChangesCount = cls.schedule_changes.filter((sc) => sc.status === 'PENDING').length;
      const approvedChangesCount = cls.schedule_changes.filter((sc) => sc.status === 'APPROVED').length;

      return {
        id: cls.id,
        class_code: `CLS-${String(cls.id).padStart(4, '0')}`,
        subject: cls.subject,
        grade_level: cls.grade_level,
        rate_per_session: cls.rate_per_session,
        status: cls.status,
        trial_confirmed: Boolean(cls.trial_confirmed),
        trial_date: cls.trial_date,
        agreed_schedules: cls.agreed_schedules || [],
        created_at: cls.created_at,
        ward: cls.request?.ward || cls.student?.ward || 'TP. Huế',
        tutor: {
          id: cls.tutor?.id,
          full_name: cls.tutor?.user?.full_name || 'Gia sư ĐH Huế',
          email: cls.tutor?.user?.email || '',
          phone: cls.tutor?.user?.phone || '',
          university: cls.tutor?.university || 'Đại học Huế',
          major: cls.tutor?.major || '',
          student_code: cls.tutor?.student_code || '',
          verification_status: cls.tutor?.verification_status || 'UNVERIFIED',
          avatar_url: cls.tutor?.avatar_url || null,
        },
        student: {
          id: cls.student?.id,
          full_name: cls.student?.user?.full_name || 'Học sinh',
          email: cls.student?.user?.email || '',
          phone: cls.student?.user?.phone || '',
          ward: cls.student?.ward || cls.request?.ward || 'TP. Huế',
          student_grade: cls.student?.student_grade || cls.grade_level,
          school_name: cls.student?.school_name || '',
        },
        confirmed_sessions_count: confirmedLogs.length,
        billable_confirmed_sessions: billableConfirmedLogs.length,
        total_attendance_count: cls.attendance_logs.length,
        estimated_total_tuition: estimatedTotalTuition,
        schedule_changes_count: cls.schedule_changes.length,
        pending_schedule_changes_count: pendingChangesCount,
        approved_schedule_changes_count: approvedChangesCount,
        attendance_logs: cls.attendance_logs,
        schedule_changes: cls.schedule_changes,
      };
    });

    return res.json({
      success: true,
      data: {
        classes: formatted,
        counts: statusCounts,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAnalyticsDashboard,
  listTutorVerifications,
  getTutorStudentCardForAdmin,
  decideTutorVerification,
  listUsers,
  toggleUserActive,
  listReviewsForModeration,
  toggleReviewVisibility,
  listClassesForAdmin,
};

