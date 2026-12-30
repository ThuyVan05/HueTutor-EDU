const prisma = require('../config/prisma');
const { PRIMARY_SUBJECTS, OTHER_SUBJECTS_LABEL, SHIFT_ORDER } = require('../config/constants');
const { calculateCompatibilityScore } = require('../services/matching.service');
const { generateLearningPath, buildFallbackLearningPath } = require('../services/gemini.service');
const { createNotification } = require('../services/notification.service');
const {
  checkStudentProfileComplete,
  INCOMPLETE_PROFILE_MESSAGE,
} = require('../utils/studentProfile.util');

function formatVND(amount) {
  return `${new Intl.NumberFormat('vi-VN').format(Number(amount) || 0)}đ`;
}

function sanitizeScheduleList(rawSchedules) {
  let list = rawSchedules;
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list);
    } catch {
      list = [];
    }
  }
  if (!Array.isArray(list)) return [];

  const seen = new Set();
  const cleaned = [];
  for (const s of list) {
    const day = Number(s?.day_of_week);
    const shift = String(s?.shift || '').toUpperCase();
    if (!Number.isInteger(day) || day < 2 || day > 8) continue;
    if (!SHIFT_ORDER[shift]) continue;
    const key = `${day}-${shift}`;
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push({ day_of_week: day, shift });
  }
  cleaned.sort((a, b) => a.day_of_week - b.day_of_week || SHIFT_ORDER[a.shift] - SHIFT_ORDER[b.shift]);
  return cleaned;
}

async function listOpenRequests(req, res, next) {
  try {
    const { subject, grade_level, ward, status = 'OPEN' } = req.query;

    const where = {};
    if (status && status !== 'ALL') {
      where.status = status;
    }
    if (subject) {
      if (subject === OTHER_SUBJECTS_LABEL) {
        where.subject = { notIn: PRIMARY_SUBJECTS };
      } else {
        where.subject = subject;
      }
    }
    if (grade_level) where.grade_level = grade_level;
    if (ward) where.ward = ward;

    const requests = await prisma.tutoringRequest.findMany({
      where,
      orderBy: { created_at: 'desc' },
      include: {
        student: {
          include: {
            user: {
              select: { id: true, full_name: true, phone: true },
            },
          },
        },
        classes: {
          select: { id: true, tutor_id: true, status: true },
        },
        applications: {
          select: {
            id: true,
            tutor_id: true,
            proposed_rate: true,
            status: true,
            message: true,
            created_at: true,
          },
        },
      },
    });

    let tutorProfile = null;
    if (req.user?.role === 'TUTOR') {
      tutorProfile = await prisma.tutorProfile.findUnique({
        where: { user_id: req.user.id },
        include: { availability_schedules: true },
      });
    }

    const enriched = requests
      .map((item) => {
        let compatibility_score = null;
        let match_reasons = [];
        let already_applied = false;
        let my_application = null;

        if (tutorProfile) {
          const match = calculateCompatibilityScore(tutorProfile, {
            subject: item.subject,
            grade_level: item.grade_level,
            ward: item.ward,
            desired_schedules: Array.isArray(item.desired_schedules) ? item.desired_schedules : [],
            offered_rate: item.offered_rate,
          });
          compatibility_score = match.compatibility_score;
          match_reasons = match.match_reasons;
          my_application =
            (item.applications || []).find((a) => a.tutor_id === tutorProfile.id) || null;
          already_applied =
            Boolean(my_application) || item.classes.some((c) => c.tutor_id === tutorProfile.id);
        }

        const pendingApplicationsCount = (item.applications || []).filter(
          (a) => a.status === 'PENDING'
        ).length;

        return {
          ...item,
          student_name: item.student.user.full_name,
          compatibility_score,
          match_reasons,
          already_applied,
          my_application,
          applications_count: pendingApplicationsCount,
        };
      })
      .sort((a, b) => {
        if (a.compatibility_score !== null && b.compatibility_score !== null) {
          return b.compatibility_score - a.compatibility_score;
        }
        return new Date(b.created_at) - new Date(a.created_at);
      });

    return res.json({
      success: true,
      data: enriched,
    });
  } catch (err) {
    next(err);
  }
}

async function listMyRequests(req, res, next) {
  try {
    const studentProfile = await prisma.studentProfile.findUnique({
      where: { user_id: req.user.id },
    });

    if (!studentProfile) {
      return res.json({ success: true, data: [] });
    }

    const requests = await prisma.tutoringRequest.findMany({
      where: { student_id: studentProfile.id },
      orderBy: { created_at: 'desc' },
      include: {
        classes: {
          include: {
            tutor: {
              include: {
                user: { select: { id: true, full_name: true } },
              },
            },
            learning_path: {
              include: {
                milestones: { orderBy: { week_number: 'asc' } },
              },
            },
          },
        },
        applications: {
          orderBy: { created_at: 'desc' },
          include: {
            tutor: {
              include: {
                user: { select: { id: true, full_name: true } },
                availability_schedules: true,
              },
            },
          },
        },
      },
    });

    return res.json({
      success: true,
      data: requests,
    });
  } catch (err) {
    next(err);
  }
}

async function createRequest(req, res, next) {
  try {
    const {
      title,
      subject,
      grade_level,
      ward,
      desired_schedules = [],
      current_level,
      learning_goal,
      offered_rate,
    } = req.body;

    if (!title || !subject || !grade_level || !ward || !current_level || !learning_goal) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng điền đầy đủ tiêu đề, môn học, cấp học, phường, học lực hiện tại và mục tiêu học tập.',
      });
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

    const created = await prisma.tutoringRequest.create({
      data: {
        student_id: studentProfile.id,
        title: title.trim(),
        subject,
        grade_level,
        ward,
        desired_schedules: Array.isArray(desired_schedules) ? desired_schedules : [],
        current_level: current_level.trim(),
        learning_goal: learning_goal.trim(),
        offered_rate: Math.max(80000, Number(offered_rate) || 150000),
        status: 'OPEN',
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Đăng yêu cầu tìm gia sư thành công.',
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

async function updateRequestStatus(req, res, next) {
  try {
    const requestId = Number(req.params.id);
    const { status } = req.body;

    if (!['OPEN', 'MATCHED', 'CLOSED'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Trạng thái yêu cầu không hợp lệ.' });
    }

    const studentProfile = await prisma.studentProfile.findUnique({
      where: { user_id: req.user.id },
    });

    const existing = await prisma.tutoringRequest.findUnique({ where: { id: requestId } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu tìm gia sư.' });
    }

    if (req.user.role !== 'ADMIN' && existing.student_id !== studentProfile?.id) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền chỉnh sửa yêu cầu này.' });
    }

    const updated = await prisma.tutoringRequest.update({
      where: { id: requestId },
      data: { status },
    });

    return res.json({
      success: true,
      message: 'Cập nhật trạng thái yêu cầu thành công.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function generateAiLearningPathForRequest(req, res, next) {
  try {
    const requestId = Number(req.params.id);
    const { weeks = 6 } = req.body;

    const existing = await prisma.tutoringRequest.findUnique({
      where: { id: requestId },
      include: {
        classes: {
          orderBy: { created_at: 'desc' },
          take: 1,
        },
      },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu tìm gia sư.' });
    }

    const aiPlan = await generateLearningPath({
      subject: existing.subject,
      grade_level: existing.grade_level,
      current_level: existing.current_level,
      learning_goal: existing.learning_goal,
      weeks,
    });

    // Nếu yêu cầu này đã có lớp học gắn liền -> lưu ngay vào learning_paths & learning_milestones trong DB
    let savedLearningPath = null;
    if (existing.classes.length > 0) {
      const targetClass = existing.classes[0];
      const existingPath = await prisma.learningPath.findUnique({
        where: { class_id: targetClass.id },
      });

      if (existingPath) {
        await prisma.learningMilestone.deleteMany({ where: { learning_path_id: existingPath.id } });
        savedLearningPath = await prisma.learningPath.update({
          where: { id: existingPath.id },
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
          include: { milestones: { orderBy: { week_number: 'asc' } } },
        });
      } else {
        savedLearningPath = await prisma.learningPath.create({
          data: {
            class_id: targetClass.id,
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
    }

    return res.json({
      success: true,
      message: savedLearningPath
        ? 'Đã tạo lộ trình học tập cá nhân hóa bằng AI và lưu vào lớp học.'
        : 'Đã tạo lộ trình học tập cá nhân hóa bằng AI thành công.',
      data: {
        ...aiPlan,
        saved_class_id: savedLearningPath ? savedLearningPath.class_id : null,
        learning_path: savedLearningPath,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function previewAiLearningPath(req, res, next) {
  try {
    const { subject, grade_level, current_level, learning_goal, weeks = 6 } = req.body;
    if (!subject || !grade_level) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn Môn học và Cấp học để AI tạo lộ trình.',
      });
    }

    const aiPlan = await generateLearningPath({
      subject,
      grade_level,
      current_level,
      learning_goal,
      weeks,
    });

    return res.json({
      success: true,
      message: 'Đã sinh lộ trình học tập cá nhân hóa bằng AI.',
      data: aiPlan,
    });
  } catch (err) {
    next(err);
  }
}

async function acceptRequestByTutor(req, res, next) {
  try {
    const requestId = Number(req.params.id);
    if (!Number.isInteger(requestId) || requestId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID yêu cầu tìm gia sư không hợp lệ.',
      });
    }

    const { trial_date, auto_generate_path = true, weeks = 6 } = req.body || {};

    const tutorProfile = await prisma.tutorProfile.findUnique({
      where: { user_id: req.user.id },
      include: { availability_schedules: true },
    });

    if (!tutorProfile) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy hồ sơ gia sư.' });
    }

    if (tutorProfile.verification_status !== 'VERIFIED') {
      return res.status(403).json({
        success: false,
        message:
          'Hồ sơ của bạn chưa hoàn tất xác thực 3 lớp (cần được Quản trị viên duyệt thẻ sinh viên) nên chưa thể nhận lớp.',
      });
    }

    const tutoringRequest = await prisma.tutoringRequest.findUnique({
      where: { id: requestId },
      include: {
        student: {
          include: { user: true },
        },
      },
    });

    if (!tutoringRequest) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu tìm gia sư.' });
    }

    if (tutoringRequest.status !== 'OPEN') {
      return res.status(400).json({
        success: false,
        message: 'Yêu cầu tìm gia sư này đã được kết nối hoặc đã đóng.',
      });
    }

    const existingClass = await prisma.class.findFirst({
      where: {
        request_id: requestId,
        tutor_id: tutorProfile.id,
      },
    });

    if (existingClass) {
      return res.status(409).json({
        success: false,
        message: 'Bạn đã nhận lịch dạy thử cho yêu cầu này rồi.',
      });
    }

    let parsedTrialDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    if (trial_date) {
      const candidate =
        typeof trial_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(trial_date.trim())
          ? new Date(`${trial_date.trim()}T12:00:00`)
          : new Date(trial_date);
      if (!Number.isNaN(candidate.getTime())) {
        parsedTrialDate = candidate;
      }
    }

    const desiredList = sanitizeScheduleList(tutoringRequest.desired_schedules);
    const tutorAvailSet = new Set(
      (tutorProfile.availability_schedules || []).map((s) => `${s.day_of_week}-${s.shift}`)
    );
    const matchedSlots = desiredList.filter((s) => tutorAvailSet.has(`${s.day_of_week}-${s.shift}`));
    const agreedSchedules = matchedSlots.length > 0 ? matchedSlots : desiredList;

    const resolvedRate = Math.max(
      50000,
      Number(tutoringRequest.offered_rate) || Number(tutorProfile.hourly_rate) || 150000
    );

    // Giao dịch nguyên tử: chuyển yêu cầu sang MATCHED (chỉ khi còn OPEN) và tạo lớp học mới
    const createdClass = await prisma.$transaction(async (tx) => {
      const updatedReq = await tx.tutoringRequest.updateMany({
        where: { id: tutoringRequest.id, status: 'OPEN' },
        data: { status: 'MATCHED' },
      });

      if (updatedReq.count === 0) {
        return null;
      }

      return tx.class.create({
        data: {
          request_id: tutoringRequest.id,
          tutor_id: tutorProfile.id,
          student_id: tutoringRequest.student_id,
          subject: tutoringRequest.subject,
          grade_level: tutoringRequest.grade_level,
          rate_per_session: resolvedRate,
          status: 'TRIAL',
          trial_date: parsedTrialDate,
          ...(agreedSchedules.length > 0 ? { agreed_schedules: agreedSchedules } : {}),
        },
      });
    });

    if (!createdClass) {
      return res.status(409).json({
        success: false,
        message: 'Yêu cầu tìm gia sư này vừa được gia sư khác nhận hoặc đã đóng.',
      });
    }

    // Chỉ khởi tạo 1 bản ghi learning_paths trống (lưu mục tiêu học tập) — không sinh sẵn các tuần cố định
    try {
      const goalSummary = tutoringRequest.learning_goal?.trim()
        ? `Mục tiêu học tập: ${tutoringRequest.learning_goal.trim()}${
            tutoringRequest.current_level?.trim()
              ? ` • Học lực hiện tại: ${tutoringRequest.current_level.trim()}`
              : ''
          }`
        : `Kế hoạch học tập môn ${tutoringRequest.subject} (${tutoringRequest.grade_level}).`;

      await prisma.learningPath.create({
        data: {
          class_id: createdClass.id,
          summary: goalSummary,
          generated_by_ai: false,
        },
      });
    } catch (pathErr) {
      console.warn('[acceptRequestByTutor] Không thể khởi tạo bản ghi learning_paths:', pathErr.message);
    }

    try {
      await createNotification({
        userId: tutoringRequest.student.user_id,
        title: 'Gia sư đã nhận dạy thử yêu cầu của bạn!',
        message: `Gia sư ${req.user.full_name} (${tutorProfile.university || 'ĐH Huế'}) đã xác nhận nhận dạy thử môn ${tutoringRequest.subject}.`,
        link: `/classes/${createdClass.id}`,
      });
    } catch (notiErr) {
      console.warn('[acceptRequestByTutor] Lỗi gửi thông báo:', notiErr.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Nhận lớp thành công! Lớp học thử đã được khởi tạo — bạn có thể dùng AI gợi ý kế hoạch buổi dạy đầu tiên.',
      data: createdClass,
    });
  } catch (err) {
    next(err);
  }
}

async function applyToRequest(req, res, next) {
  try {
    const requestId = Number(req.params.id);
    if (!Number.isInteger(requestId) || requestId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID yêu cầu tìm gia sư không hợp lệ.',
      });
    }

    const { message = '', proposed_rate } = req.body || {};

    const tutorProfile = await prisma.tutorProfile.findUnique({
      where: { user_id: req.user.id },
    });

    if (!tutorProfile) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy hồ sơ gia sư.' });
    }

    if (tutorProfile.verification_status !== 'VERIFIED') {
      return res.status(403).json({
        success: false,
        message:
          'Hồ sơ của bạn chưa hoàn tất xác thực 3 lớp (cần được Quản trị viên duyệt thẻ sinh viên) nên chưa thể ứng tuyển nhận lớp.',
      });
    }

    const tutoringRequest = await prisma.tutoringRequest.findUnique({
      where: { id: requestId },
      include: {
        student: { include: { user: true } },
      },
    });

    if (!tutoringRequest) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu tìm gia sư.' });
    }

    if (tutoringRequest.status !== 'OPEN') {
      return res.status(400).json({
        success: false,
        message: 'Yêu cầu tìm gia sư này đã được kết nối hoặc đã đóng.',
      });
    }

    let resolvedProposedRate = Number(tutoringRequest.offered_rate) || 150000;
    if (proposed_rate !== undefined && proposed_rate !== null && String(proposed_rate).trim() !== '') {
      const parsed = Math.round(Number(proposed_rate));
      if (!Number.isFinite(parsed) || parsed < 50000 || parsed > 5000000) {
        return res.status(400).json({
          success: false,
          message: 'Mức học phí đề xuất không hợp lệ (tối thiểu 50.000đ và tối đa 5.000.000đ/buổi).',
        });
      }
      resolvedProposedRate = parsed;
    }

    const existingApp = await prisma.requestApplication.findUnique({
      where: {
        request_id_tutor_id: {
          request_id: requestId,
          tutor_id: tutorProfile.id,
        },
      },
    });

    if (existingApp) {
      return res.status(409).json({
        success: false,
        message: 'Bạn đã gửi đơn ứng tuyển cho yêu cầu này rồi.',
      });
    }

    const createdApp = await prisma.requestApplication.create({
      data: {
        request_id: requestId,
        tutor_id: tutorProfile.id,
        proposed_rate: resolvedProposedRate,
        message: String(message || '').trim() || null,
        status: 'PENDING',
      },
    });

    const isNegotiatedRate = resolvedProposedRate !== Number(tutoringRequest.offered_rate);
    const rateNote = isNegotiatedRate
      ? ` với mức học phí tham khảo đề xuất ${formatVND(resolvedProposedRate)}/buổi (tin đăng: ${formatVND(tutoringRequest.offered_rate)}/buổi)`
      : ` với mức học phí tham khảo ${formatVND(resolvedProposedRate)}/buổi`;

    try {
      await createNotification({
        userId: tutoringRequest.student.user_id,
        title: `Gia sư ứng tuyển môn ${tutoringRequest.subject}`,
        message: `Gia sư ${req.user.full_name} vừa ứng tuyển vào yêu cầu tìm gia sư ${tutoringRequest.subject} của bạn${rateNote}.`,
        link: '/student/requests',
      });
    } catch (notiErr) {
      console.warn('[applyToRequest] Lỗi gửi thông báo:', notiErr.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Đã gửi đơn ứng tuyển thành công! Đang chờ Phụ huynh / Học sinh xem xét và duyệt.',
      data: createdApp,
    });
  } catch (err) {
    next(err);
  }
}

async function respondToApplication(req, res, next) {
  try {
    const appId = Number(req.params.appId);
    if (!Number.isInteger(appId) || appId <= 0) {
      return res.status(400).json({ success: false, message: 'ID đơn ứng tuyển không hợp lệ.' });
    }

    const nextStatus = String(req.body?.status || '').toUpperCase();
    if (!['ACCEPTED', 'REJECTED'].includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái phản hồi chỉ chấp nhận ACCEPTED hoặc REJECTED.',
      });
    }

    const application = await prisma.requestApplication.findUnique({
      where: { id: appId },
      include: {
        request: {
          include: {
            student: { include: { user: true } },
            applications: {
              where: { status: 'PENDING' },
              include: { tutor: true },
            },
          },
        },
        tutor: {
          include: {
            user: true,
            availability_schedules: true,
          },
        },
      },
    });

    if (!application) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn ứng tuyển.' });
    }

    const isOwnerStudent =
      req.user.role === 'STUDENT' && application.request.student.user_id === req.user.id;
    if (!isOwnerStudent) {
      return res.status(403).json({
        success: false,
        message: 'Chỉ Học sinh đã đăng yêu cầu này mới có quyền duyệt hoặc từ chối đơn ứng tuyển.',
      });
    }

    if (application.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: 'Đơn ứng tuyển này đã được xử lý trước đó.',
      });
    }

    if (nextStatus === 'REJECTED') {
      const rejectedApp = await prisma.requestApplication.update({
        where: { id: appId },
        data: { status: 'REJECTED' },
      });

      try {
        await createNotification({
          userId: application.tutor.user_id,
          title: `Phản hồi ứng tuyển - ${application.request.subject}`,
          message: `Học sinh ${application.request.student.user.full_name} chưa chọn đơn ứng tuyển của bạn cho yêu cầu môn ${application.request.subject}. Bạn có thể ứng tuyển các lớp phù hợp khác.`,
          link: '/tutor/requests',
        });
      } catch (notiErr) {
        console.warn('[respondToApplication] Lỗi gửi thông báo từ chối:', notiErr.message);
      }

      return res.json({
        success: true,
        message: 'Đã từ chối đơn ứng tuyển của gia sư.',
        data: { application: rejectedApp, created_class: null },
      });
    }

    // Học sinh bấm DUYỆT (ACCEPTED) -> Chốt đơn này, từ chối các đơn còn lại, chuyển request sang MATCHED và khởi tạo lớp TRIAL (trial_confirmed = false)
    if (application.request.status !== 'OPEN') {
      return res.status(400).json({
        success: false,
        message: 'Yêu cầu tìm gia sư này đã được kết nối hoặc đã đóng.',
      });
    }

    const desiredList = sanitizeScheduleList(application.request.desired_schedules);
    const tutorAvailSet = new Set(
      (application.tutor.availability_schedules || []).map((s) => `${s.day_of_week}-${s.shift}`)
    );
    const matchedSlots = desiredList.filter((s) => tutorAvailSet.has(`${s.day_of_week}-${s.shift}`));
    const agreedSchedules = matchedSlots.length > 0 ? matchedSlots : desiredList;

    const resolvedRate = Math.max(
      50000,
      Number(application.proposed_rate) ||
        Number(application.request.offered_rate) ||
        Number(application.tutor.hourly_rate) ||
        150000
    );
    const defaultTrialDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);

    const txResult = await prisma.$transaction(async (tx) => {
      const updatedReq = await tx.tutoringRequest.updateMany({
        where: { id: application.request_id, status: 'OPEN' },
        data: { status: 'MATCHED' },
      });

      if (updatedReq.count === 0) {
        return null;
      }

      const acceptedApp = await tx.requestApplication.update({
        where: { id: application.id },
        data: { status: 'ACCEPTED' },
      });

      await tx.requestApplication.updateMany({
        where: {
          request_id: application.request_id,
          id: { not: application.id },
          status: 'PENDING',
        },
        data: { status: 'REJECTED' },
      });

      const createdClass = await tx.class.create({
        data: {
          request_id: application.request_id,
          tutor_id: application.tutor_id,
          student_id: application.request.student_id,
          subject: application.request.subject,
          grade_level: application.request.grade_level,
          rate_per_session: resolvedRate,
          status: 'TRIAL',
          trial_confirmed: false,
          trial_date: defaultTrialDate,
          ...(agreedSchedules.length > 0 ? { agreed_schedules: agreedSchedules } : {}),
        },
      });

      return { acceptedApp, createdClass };
    });

    if (!txResult) {
      return res.status(409).json({
        success: false,
        message: 'Yêu cầu tìm gia sư này vừa được kết nối trước đó.',
      });
    }

    const { acceptedApp, createdClass } = txResult;

    // Chỉ khởi tạo 1 bản ghi learning_paths trống (lưu mục tiêu học tập) — không sinh sẵn các tuần cố định
    try {
      const goalSummary = application.request.learning_goal?.trim()
        ? `Mục tiêu học tập: ${application.request.learning_goal.trim()}${
            application.request.current_level?.trim()
              ? ` • Học lực hiện tại: ${application.request.current_level.trim()}`
              : ''
          }`
        : `Kế hoạch học tập môn ${application.request.subject} (${application.request.grade_level}).`;

      await prisma.learningPath.create({
        data: {
          class_id: createdClass.id,
          summary: goalSummary,
          generated_by_ai: false,
        },
      });
    } catch (pathErr) {
      console.warn('[respondToApplication] Không thể khởi tạo bản ghi learning_paths:', pathErr.message);
    }

    // Thông báo cho Gia sư được duyệt
    try {
      await createNotification({
        userId: application.tutor.user_id,
        title: `Chúc mừng! Học sinh đã duyệt ứng tuyển lớp ${application.request.subject}`,
        message: `Chúc mừng! Phụ huynh / Học sinh ${application.request.student.user.full_name} đã duyệt ứng tuyển của bạn cho môn ${application.request.subject} với mức học phí tham khảo thỏa thuận ${formatVND(resolvedRate)}/buổi. Hãy vào xác nhận lịch dạy thử.`,
        link: `/classes/${createdClass.id}`,
      });
    } catch (notiErr) {
      console.warn('[respondToApplication] Lỗi gửi thông báo duyệt:', notiErr.message);
    }

    // Thông báo nhẹ cho các gia sư khác đã ứng tuyển yêu cầu này
    const otherPendingApps = (application.request.applications || []).filter(
      (a) => a.id !== application.id
    );
    for (const other of otherPendingApps) {
      try {
        await createNotification({
          userId: other.tutor.user_id,
          title: `Yêu cầu lớp ${application.request.subject} đã đủ gia sư`,
          message: `Học sinh đã chọn được gia sư phù hợp cho yêu cầu môn ${application.request.subject}. Bạn có thể xem thêm các yêu cầu mới khác nhé.`,
          link: '/tutor/requests',
        });
      } catch {
        // non-blocking
      }
    }

    return res.json({
      success: true,
      message:
        'Đã duyệt gia sư và mở lớp Học thử thành công! Đang chờ Gia sư xác nhận lịch dạy thử.',
      data: {
        application: acceptedApp,
        created_class: createdClass,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listOpenRequests,
  listMyRequests,
  createRequest,
  updateRequestStatus,
  generateAiLearningPathForRequest,
  previewAiLearningPath,
  acceptRequestByTutor,
  applyToRequest,
  respondToApplication,
};

