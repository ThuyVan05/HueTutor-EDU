const prisma = require('../config/prisma');
const { SHIFT_ORDER } = require('../config/constants');
const { generateLearningPath } = require('../services/gemini.service');
const { createNotification } = require('../services/notification.service');
const {
  checkStudentProfileComplete,
  INCOMPLETE_PROFILE_MESSAGE,
} = require('../utils/studentProfile.util');

function sanitizeSchedules(rawSchedules) {
  if (!Array.isArray(rawSchedules)) return [];
  const seen = new Set();
  const valid = [];
  for (const item of rawSchedules) {
    const day = Number(item?.day_of_week);
    const shift = String(item?.shift || '').toUpperCase();
    if (!Number.isInteger(day) || day < 2 || day > 8) continue;
    if (!SHIFT_ORDER[shift]) continue;
    const key = `${day}-${shift}`;
    if (seen.has(key)) continue;
    seen.add(key);
    valid.push({ day_of_week: day, shift });
  }
  valid.sort((a, b) => a.day_of_week - b.day_of_week || SHIFT_ORDER[a.shift] - SHIFT_ORDER[b.shift]);
  return valid;
}

async function listMyClasses(req, res, next) {
  try {
    const { status } = req.query;
    const where = {};

    if (status && status !== 'ALL') {
      where.status = status;
    }

    if (req.user.role === 'STUDENT') {
      const studentProfile = await prisma.studentProfile.findUnique({
        where: { user_id: req.user.id },
      });
      if (!studentProfile) return res.json({ success: true, data: [] });
      where.student_id = studentProfile.id;
    } else if (req.user.role === 'TUTOR') {
      const tutorProfile = await prisma.tutorProfile.findUnique({
        where: { user_id: req.user.id },
      });
      if (!tutorProfile) return res.json({ success: true, data: [] });
      where.tutor_id = tutorProfile.id;
    }

    const classes = await prisma.class.findMany({
      where,
      orderBy: { created_at: 'desc' },
      include: {
        request: true,
        tutor: {
          include: {
            user: { select: { id: true, full_name: true, phone: true, email: true } },
          },
        },
        student: {
          include: {
            user: { select: { id: true, full_name: true, phone: true, email: true } },
          },
        },
        learning_path: {
          include: {
            milestones: { orderBy: { week_number: 'asc' } },
          },
        },
        attendance_logs: {
          orderBy: { session_date: 'desc' },
        },
        reviews: {
          where: { is_hidden: false },
        },
      },
    });

    const formatted = classes.map((cls) => {
      const milestones = cls.learning_path?.milestones || [];
      const completedMilestones = milestones.filter((m) => m.status === 'COMPLETED').length;
      const progressPercent =
        milestones.length > 0 ? Math.round((completedMilestones / milestones.length) * 100) : 0;

      const confirmedLogs = cls.attendance_logs.filter((a) => a.status === 'CONFIRMED');
      const billableLogs = confirmedLogs.filter((a) => !a.is_trial);
      const trialLogs = cls.attendance_logs.filter((a) => a.is_trial);
      const pendingSessions = cls.attendance_logs.filter((a) => a.status === 'PENDING_CONFIRM').length;
      const estimatedTuition = billableLogs.length * cls.rate_per_session;

      return {
        ...cls,
        summary_stats: {
          total_milestones: milestones.length,
          completed_milestones: completedMilestones,
          progress_percent: progressPercent,
          total_sessions: cls.attendance_logs.length,
          confirmed_sessions: confirmedLogs.length,
          billable_sessions: billableLogs.length,
          trial_sessions: trialLogs.length,
          has_trial_log: trialLogs.length > 0,
          pending_sessions: pendingSessions,
          estimated_tuition: estimatedTuition,
        },
      };
    });

    return res.json({
      success: true,
      data: formatted,
    });
  } catch (err) {
    next(err);
  }
}

async function bookTrialClass(req, res, next) {
  try {
    const {
      tutor_id,
      request_id = null,
      subject,
      grade_level,
      trial_date,
      agreed_schedules = [],
      current_level,
      learning_goal,
      auto_generate_path = true,
      weeks = 6,
    } = req.body;

    if (!tutor_id || !subject || !grade_level) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn gia sư, môn học và cấp học để đặt lịch học thử.',
      });
    }

    const tutorProfile = await prisma.tutorProfile.findUnique({
      where: { id: Number(tutor_id) },
      include: { user: true, availability_schedules: true },
    });

    if (!tutorProfile) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy gia sư.' });
    }

    if (tutorProfile.verification_status !== 'VERIFIED' || !tutorProfile.user?.is_active) {
      return res.status(403).json({
        success: false,
        message:
          'Gia sư này chưa hoàn tất xác thực 3 lớp (thẻ sinh viên chưa được duyệt) nên hiện chưa thể nhận đặt lịch học thử.',
      });
    }

    const sanitizedAgreed = sanitizeSchedules(agreed_schedules);
    if (sanitizedAgreed.length > 0 && tutorProfile.availability_schedules.length > 0) {
      const availableSet = new Set(
        tutorProfile.availability_schedules.map((s) => `${s.day_of_week}-${s.shift}`)
      );
      const hasUnavailable = sanitizedAgreed.some(
        (s) => !availableSet.has(`${s.day_of_week}-${s.shift}`)
      );
      if (hasUnavailable) {
        return res.status(400).json({
          success: false,
          message:
            'Một số ca học bạn chọn hiện gia sư không rảnh. Vui lòng chỉ chọn trong các ô lịch rảnh của gia sư.',
        });
      }
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { student_profile: true },
    });

    if (!checkStudentProfileComplete(currentUser, currentUser?.student_profile)) {
      return res.status(403).json({
        success: false,
        code: 'PROFILE_INCOMPLETE',
        message: INCOMPLETE_PROFILE_MESSAGE,
      });
    }

    const studentProfile = currentUser.student_profile;

    const parsedTrialDate = trial_date
      ? new Date(trial_date)
      : new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);

    const createdClass = await prisma.class.create({
      data: {
        request_id: request_id ? Number(request_id) : null,
        tutor_id: tutorProfile.id,
        student_id: studentProfile.id,
        subject,
        grade_level,
        rate_per_session: tutorProfile.hourly_rate || 150000,
        status: 'TRIAL',
        trial_date: parsedTrialDate,
        agreed_schedules: sanitizedAgreed.length > 0 ? sanitizedAgreed : undefined,
      },
    });

    if (request_id) {
      await prisma.tutoringRequest.updateMany({
        where: { id: Number(request_id), student_id: studentProfile.id },
        data: { status: 'MATCHED' },
      });
    }

    let learningPath = null;
    if (auto_generate_path) {
      const aiPlan = await generateLearningPath({
        subject,
        grade_level,
        current_level: current_level || 'Trung bình khá, cần đánh giá thêm sau buổi học thử',
        learning_goal: learning_goal || 'Cải thiện nền tảng và đạt điểm cao trong kỳ thi sắp tới',
        weeks,
      });

      learningPath = await prisma.learningPath.create({
        data: {
          class_id: createdClass.id,
          summary: aiPlan.summary,
          generated_by_ai: aiPlan.generated_by_ai,
          milestones: {
            create: aiPlan.milestones.map((m) => ({
              week_number: m.week_number,
              topic_title: m.topic_title,
              objectives: m.objectives,
              status: 'PENDING',
            })),
          },
        },
        include: { milestones: { orderBy: { week_number: 'asc' } } },
      });
    }

    await createNotification({
      userId: tutorProfile.user_id,
      title: 'Có lịch đặt học thử mới!',
      message: `Học sinh ${req.user.full_name} vừa đặt lịch học thử 1 buổi môn ${subject} (${grade_level})${
        sanitizedAgreed.length > 0 ? ` với ${sanitizedAgreed.length} ca học cố định/tuần` : ''
      } cùng bạn.`,
      link: `/classes/${createdClass.id}`,
    });

    return res.status(201).json({
      success: true,
      message: 'Đặt lịch học thử thành công! Bạn có thể theo dõi lớp và lộ trình học ngay bây giờ.',
      data: {
        ...createdClass,
        learning_path: learningPath,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getClassById(req, res, next) {
  try {
    const classId = Number(req.params.id);
    if (Number.isNaN(classId)) {
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ.' });
    }

    const cls = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        request: true,
        tutor: {
          include: {
            user: { select: { id: true, full_name: true, phone: true, email: true } },
            availability_schedules: true,
          },
        },
        student: {
          include: {
            user: { select: { id: true, full_name: true, phone: true, email: true } },
          },
        },
        learning_path: {
          include: {
            milestones: { orderBy: { week_number: 'asc' } },
          },
        },
        attendance_logs: {
          orderBy: { session_date: 'desc' },
        },
        reviews: {
          where: { is_hidden: false },
          orderBy: { created_at: 'desc' },
          include: {
            reviewer: { select: { id: true, full_name: true, role: true } },
            reviewee: { select: { id: true, full_name: true, role: true } },
          },
        },
        schedule_changes: {
          orderBy: { created_at: 'desc' },
        },
      },
    });

    if (!cls) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học.' });
    }

    const isOwner =
      req.user.role === 'ADMIN' ||
      cls.tutor.user_id === req.user.id ||
      cls.student.user_id === req.user.id;

    if (!isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền xem thông tin lớp học này.',
      });
    }

    const milestones = cls.learning_path?.milestones || [];
    const completedMilestones = milestones.filter((m) => m.status === 'COMPLETED').length;
    const progressPercent =
      milestones.length > 0 ? Math.round((completedMilestones / milestones.length) * 100) : 0;

    const confirmedLogs = cls.attendance_logs.filter((a) => a.status === 'CONFIRMED');
    const billableConfirmedLogs = confirmedLogs.filter((a) => !a.is_trial);
    const confirmedTrialLogs = confirmedLogs.filter((a) => a.is_trial);
    const allTrialLogs = cls.attendance_logs.filter((a) => a.is_trial);
    const pendingLogs = cls.attendance_logs.filter((a) => a.status === 'PENDING_CONFIRM');
    const disputedLogs = cls.attendance_logs.filter((a) => a.status === 'DISPUTED');

    const totalConfirmedHours = confirmedLogs.reduce((sum, l) => sum + (l.duration_hours || 0), 0);
    // Chỉ tính học phí trên các buổi đã xác nhận (CONFIRMED) và KHÔNG phải buổi học thử miễn phí (is_trial === false)
    const estimatedTuition = billableConfirmedLogs.length * cls.rate_per_session;

    // Cho phép đánh giá định kỳ (nhiều đợt) và đánh giá tổng kết (tối đa 1 lần) ngay khi lớp có >= 1 buổi CONFIRMED
    const myReviews = cls.reviews.filter((r) => r.reviewer_id === req.user.id);
    const hasFinalReview = myReviews.some((r) => r.review_type === 'FINAL');
    const myPeriodicCount = myReviews.filter((r) => r.review_type === 'PERIODIC').length;
    const canReview =
      req.user.role !== 'ADMIN' && cls.status !== 'CANCELLED' && confirmedLogs.length >= 1;

    // Bảo vệ quyền riêng tư: chỉ mở khóa số nhà cụ thể & SĐT Học sinh cho Gia sư khi lớp đã xác nhận lịch dạy thử (trial_confirmed === true) hoặc đã ACTIVE/COMPLETED
    const isContactUnlocked =
      req.user.role === 'ADMIN' ||
      cls.student.user_id === req.user.id ||
      Boolean(cls.trial_confirmed) ||
      cls.status === 'ACTIVE' ||
      cls.status === 'COMPLETED';

    const sanitizedStudent = {
      ...cls.student,
      address: isContactUnlocked ? cls.student.address : null,
      user: {
        ...cls.student.user,
        phone: isContactUnlocked ? cls.student.user?.phone || null : null,
        email: isContactUnlocked ? cls.student.user?.email || null : null,
      },
    };

    const studentContactProfile = {
      is_contact_unlocked: isContactUnlocked,
      full_name: cls.student.user?.full_name || '',
      phone: isContactUnlocked ? cls.student.user?.phone || null : null,
      grade_level: cls.student.student_grade || cls.grade_level,
      school_name: cls.student.school_name || null,
      district_ward: cls.student.ward || cls.request?.ward || 'TP. Huế',
      address_detail: isContactUnlocked ? cls.student.address || null : null,
      current_level: cls.request?.current_level || null,
      learning_goal: cls.request?.learning_goal || null,
    };

    return res.json({
      success: true,
      data: {
        ...cls,
        student: sanitizedStudent,
        student_contact_profile: studentContactProfile,
        summary_stats: {
          total_milestones: milestones.length,
          completed_milestones: completedMilestones,
          progress_percent: progressPercent,
          total_sessions: cls.attendance_logs.length,
          confirmed_sessions: confirmedLogs.length,
          billable_sessions: billableConfirmedLogs.length,
          confirmed_trial_sessions: confirmedTrialLogs.length,
          trial_sessions: allTrialLogs.length,
          has_trial_log: allTrialLogs.length > 0,
          pending_sessions: pendingLogs.length,
          disputed_sessions: disputedLogs.length,
          total_confirmed_hours: totalConfirmedHours,
          estimated_tuition: estimatedTuition,
        },
        review_eligibility: {
          can_review: canReview,
          can_submit_periodic: canReview,
          can_submit_final: canReview && !hasFinalReview,
          has_final_review: hasFinalReview,
          already_reviewed: myReviews.length > 0,
          my_reviews_count: myReviews.length,
          my_periodic_count: myPeriodicCount,
          total_periodic_reviews: cls.reviews.filter((r) => r.review_type === 'PERIODIC').length,
          total_final_reviews: cls.reviews.filter((r) => r.review_type === 'FINAL').length,
          confirmed_sessions_required: 1,
          confirmed_sessions_count: confirmedLogs.length,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateClassStatus(req, res, next) {
  try {
    const classId = Number(req.params.id);
    const { status } = req.body;

    if (!['TRIAL', 'ACTIVE', 'COMPLETED', 'CANCELLED'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Trạng thái lớp học không hợp lệ.' });
    }

    const cls = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        tutor: { include: { user: true } },
        student: { include: { user: true } },
      },
    });

    if (!cls) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học.' });
    }

    const isStudent = cls.student.user_id === req.user.id;
    const isTutor = cls.tutor.user_id === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isStudent && !isTutor && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền cập nhật lớp học này.' });
    }

    // Gia sư chưa hoàn tất xác thực 3 lớp không được phép xác nhận dạy thử hoặc cập nhật trạng thái lớp
    if (isTutor && !isAdmin && cls.tutor.verification_status !== 'VERIFIED') {
      return res.status(403).json({
        success: false,
        message:
          'Hồ sơ của bạn chưa hoàn tất xác thực 3 lớp (cần được Quản trị viên duyệt thẻ sinh viên) nên chưa thể xác nhận lịch học thử.',
      });
    }

    // Chỉ Học sinh hoặc Admin được phép chốt mở lớp chính thức từ TRIAL -> ACTIVE
    if (status === 'ACTIVE' && cls.status === 'TRIAL' && !isStudent && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Chỉ Học sinh mới có quyền bấm Chốt mở lớp chính thức sau buổi học thử.',
      });
    }

    const updated = await prisma.class.update({
      where: { id: classId },
      data: {
        status,
        ...(status === 'ACTIVE' ? { trial_confirmed: true } : {}),
      },
    });

    if (status === 'ACTIVE' && cls.request_id) {
      await prisma.tutoringRequest.update({
        where: { id: cls.request_id },
        data: { status: 'MATCHED' },
      });
    }

    const recipientUserId = isStudent ? cls.tutor.user_id : cls.student.user_id;
    const statusLabelMap = {
      ACTIVE: 'đã được chốt mở lớp CHÍNH THỨC',
      COMPLETED: 'đã hoàn thành khóa học',
      CANCELLED: 'đã bị hủy',
      TRIAL: 'đang ở trạng thái học thử',
    };

    await createNotification({
      userId: recipientUserId,
      title: `Cập nhật trạng thái lớp ${cls.subject}`,
      message: `Lớp học môn ${cls.subject} (${cls.grade_level}) ${statusLabelMap[status]}.`,
      link: `/classes/${cls.id}`,
    });

    return res.json({
      success: true,
      message:
        status === 'ACTIVE'
          ? 'Chúc mừng! Đã chốt mở lớp học chính thức (ACTIVE).'
          : 'Cập nhật trạng thái lớp học thành công.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function generateClassLearningPath(req, res, next) {
  try {
    const classId = Number(req.params.id);
    const { current_level, learning_goal, weeks = 6 } = req.body;

    const cls = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        request: true,
        tutor: { include: { user: true } },
        student: { include: { user: true } },
        learning_path: true,
      },
    });

    if (!cls) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học.' });
    }

    const isAllowed =
      req.user.role === 'ADMIN' ||
      cls.student.user_id === req.user.id ||
      cls.tutor.user_id === req.user.id;

    if (!isAllowed) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền tạo lộ trình cho lớp này.' });
    }

    const aiPlan = await generateLearningPath({
      subject: cls.subject,
      grade_level: cls.grade_level,
      current_level: current_level || cls.request?.current_level || 'Trung bình khá',
      learning_goal: learning_goal || cls.request?.learning_goal || 'Nâng cao kết quả học tập môn học',
      weeks,
    });

    let savedPath;
    if (cls.learning_path) {
      await prisma.learningMilestone.deleteMany({
        where: { learning_path_id: cls.learning_path.id },
      });
      savedPath = await prisma.learningPath.update({
        where: { id: cls.learning_path.id },
        data: {
          summary: aiPlan.summary,
          generated_by_ai: aiPlan.generated_by_ai,
          milestones: {
            create: aiPlan.milestones.map((m) => ({
              week_number: m.week_number,
              topic_title: m.topic_title,
              objectives: m.objectives,
              status: 'PENDING',
            })),
          },
        },
        include: {
          milestones: { orderBy: { week_number: 'asc' } },
        },
      });
    } else {
      savedPath = await prisma.learningPath.create({
        data: {
          class_id: cls.id,
          summary: aiPlan.summary,
          generated_by_ai: aiPlan.generated_by_ai,
          milestones: {
            create: aiPlan.milestones.map((m) => ({
              week_number: m.week_number,
              topic_title: m.topic_title,
              objectives: m.objectives,
              status: 'PENDING',
            })),
          },
        },
        include: {
          milestones: { orderBy: { week_number: 'asc' } },
        },
      });
    }

    const recipientId =
      req.user.id === cls.student.user_id ? cls.tutor.user_id : cls.student.user_id;

    await createNotification({
      userId: recipientId,
      title: 'Lộ trình học tập AI mới đã được cập nhật',
      message: `Lộ trình ${savedPath.milestones.length} tuần cho lớp ${cls.subject} (${cls.grade_level}) vừa được khởi tạo.`,
      link: `/classes/${cls.id}`,
    });

    return res.json({
      success: true,
      message:
        aiPlan.source === 'fallback_curriculum'
          ? 'Đã tạo lộ trình học tập chuẩn sư phạm (Fallback) và lưu vào lớp học.'
          : 'Đã tạo lộ trình học tập cá nhân hóa bằng Google Gemini AI thành công!',
      data: {
        learning_path: savedPath,
        source: aiPlan.source,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateMilestone(req, res, next) {
  try {
    const classId = Number(req.params.id);
    const milestoneId = Number(req.params.milestoneId);
    const { status, tutor_note } = req.body;

    if (status && !['PENDING', 'IN_PROGRESS', 'COMPLETED'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Trạng thái chuyên đề không hợp lệ.' });
    }

    const cls = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        tutor: true,
        student: true,
        learning_path: true,
      },
    });

    if (!cls || !cls.learning_path) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học hoặc lộ trình.' });
    }

    if (req.user.role !== 'ADMIN' && cls.tutor.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Chỉ gia sư phụ trách lớp mới có quyền cập nhật tiến độ chuyên đề.',
      });
    }

    const milestone = await prisma.learningMilestone.findFirst({
      where: {
        id: milestoneId,
        learning_path_id: cls.learning_path.id,
      },
    });

    if (!milestone) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy chuyên đề tuần học.' });
    }

    const updated = await prisma.learningMilestone.update({
      where: { id: milestone.id },
      data: {
        ...(status ? { status } : {}),
        ...(tutor_note !== undefined ? { tutor_note } : {}),
      },
    });

    await createNotification({
      userId: cls.student.user_id,
      title: `Cập nhật tiến độ Tuần ${updated.week_number} - ${cls.subject}`,
      message: `Gia sư đã cập nhật chuyên đề "${updated.topic_title}" sang trạng thái ${updated.status}.`,
      link: `/classes/${cls.id}`,
    });

    return res.json({
      success: true,
      message: 'Cập nhật tiến độ chuyên đề thành công.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function confirmTrialByTutor(req, res, next) {
  try {
    const classId = Number(req.params.id);
    if (Number.isNaN(classId)) {
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ.' });
    }

    const cls = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        tutor: { include: { user: true } },
        student: { include: { user: true } },
      },
    });

    if (!cls) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học.' });
    }

    const isTutor = req.user.role === 'TUTOR' && cls.tutor.user_id === req.user.id;

    if (!isTutor) {
      return res.status(403).json({
        success: false,
        message: 'Chỉ Gia sư phụ trách lớp mới có quyền xác nhận lịch dạy thử.',
      });
    }

    if (cls.tutor.verification_status !== 'VERIFIED') {
      return res.status(403).json({
        success: false,
        message:
          'Hồ sơ của bạn chưa hoàn tất xác thực 3 lớp (cần được Quản trị viên duyệt thẻ sinh viên) nên chưa thể xác nhận lịch học thử.',
      });
    }

    if (cls.status !== 'TRIAL') {
      return res.status(400).json({
        success: false,
        message: 'Lớp học này không ở trạng thái học thử.',
      });
    }

    if (cls.trial_confirmed) {
      return res.status(400).json({
        success: false,
        message: 'Lịch học thử của lớp này đã được xác nhận trước đó.',
      });
    }

    // Bước 1: Giữ nguyên status = 'TRIAL', chỉ cập nhật trial_confirmed = true trong PostgreSQL
    const updatedClass = await prisma.class.update({
      where: { id: classId },
      data: {
        trial_confirmed: true,
      },
    });

    const trialDateText = cls.trial_date
      ? new Date(cls.trial_date).toLocaleDateString('vi-VN')
      : 'theo thỏa thuận';

    await createNotification({
      userId: cls.student.user_id,
      title: 'Gia sư đã xác nhận lịch học thử',
      message: `Gia sư ${cls.tutor.user.full_name} đã xác nhận lịch học thử môn ${cls.subject} (${cls.grade_level}) ngày ${trialDateText}.`,
      link: `/classes/${cls.id}`,
    });

    return res.json({
      success: true,
      message: `Đã xác nhận lịch học thử ngày ${trialDateText}! Lớp đang ở giai đoạn Học thử.`,
      data: updatedClass,
    });
  } catch (err) {
    next(err);
  }
}

async function activateOfficialClass(req, res, next) {
  try {
    const classId = Number(req.params.id);
    if (Number.isNaN(classId)) {
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ.' });
    }

    const cls = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        tutor: { include: { user: true } },
        student: { include: { user: true } },
      },
    });

    if (!cls) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học.' });
    }

    const isStudent = req.user.role === 'STUDENT' && cls.student.user_id === req.user.id;

    if (!isStudent) {
      return res.status(403).json({
        success: false,
        message: 'Chỉ Học sinh của lớp mới có quyền bấm Chốt mở lớp chính thức sau buổi học thử.',
      });
    }

    if (cls.status !== 'TRIAL') {
      return res.status(400).json({
        success: false,
        message: 'Lớp học này không còn ở trạng thái Học thử.',
      });
    }

    if (!cls.trial_confirmed) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chờ Gia sư xác nhận lịch dạy thử trước khi chốt mở lớp chính thức.',
      });
    }

    // Bước 2: Học sinh chốt mở lớp chính thức -> chuyển status từ TRIAL sang ACTIVE trong PostgreSQL
    const updatedClass = await prisma.class.update({
      where: { id: classId },
      data: {
        status: 'ACTIVE',
        trial_confirmed: true,
      },
    });

    if (cls.request_id) {
      await prisma.tutoringRequest.update({
        where: { id: cls.request_id },
        data: { status: 'MATCHED' },
      });
    }

    await createNotification({
      userId: cls.tutor.user_id,
      title: 'Học sinh đã chốt mở lớp chính thức',
      message: `Học sinh ${cls.student.user.full_name} đã chốt mở lớp chính thức môn ${cls.subject} (${cls.grade_level}). Các buổi điểm danh tiếp theo sẽ được tính học phí theo đơn giá ${cls.rate_per_session.toLocaleString('vi-VN')}đ/buổi.`,
      link: `/classes/${cls.id}`,
    });

    return res.json({
      success: true,
      message: 'Chúc mừng! Lớp học đã được chốt mở lớp chính thức.',
      data: updatedClass,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listMyClasses,
  bookTrialClass,
  getClassById,
  updateClassStatus,
  confirmTrialByTutor,
  activateOfficialClass,
  generateClassLearningPath,
  updateMilestone,
};

