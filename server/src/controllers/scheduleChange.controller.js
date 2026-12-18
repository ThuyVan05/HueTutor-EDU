const prisma = require('../config/prisma');
const { SHIFT_TYPES, SHIFT_LABELS } = require('../config/constants');
const { createNotification } = require('../services/notification.service');

const DAY_LABELS = {
  2: 'Thứ 2',
  3: 'Thứ 3',
  4: 'Thứ 4',
  5: 'Thứ 5',
  6: 'Thứ 6',
  7: 'Thứ 7',
  8: 'Chủ nhật',
};

function parseDateAtNoon(dateInput) {
  if (!dateInput) return null;
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const parsed = new Date(`${dateInput.trim()}T12:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const parsed = new Date(dateInput);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getDayOfWeekVN(dateObj) {
  const jsDay = dateObj.getDay();
  return jsDay === 0 ? 8 : jsDay + 1;
}

function formatDateVN(dateObj) {
  const d = new Date(dateObj);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

async function listScheduleChanges(req, res, next) {
  try {
    const classId = Number(req.params.classId);
    if (Number.isNaN(classId)) {
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ.' });
    }

    const cls = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        tutor: true,
        student: true,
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
        message: 'Bạn không có quyền xem lịch sử báo vắng & đổi lịch của lớp học này.',
      });
    }

    const items = await prisma.scheduleChange.findMany({
      where: { class_id: classId },
      orderBy: { created_at: 'desc' },
    });

    return res.json({
      success: true,
      data: items,
    });
  } catch (err) {
    next(err);
  }
}

async function createScheduleChange(req, res, next) {
  try {
    const classId = Number(req.params.classId);
    if (Number.isNaN(classId)) {
      return res.status(400).json({ success: false, message: 'ID lớp học không hợp lệ.' });
    }

    const { original_date, makeup_date, makeup_shift, reason } = req.body;

    if (!original_date || !makeup_date || !makeup_shift || !reason || !String(reason).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ ngày xin báo vắng, lý do, ngày học bù và ca học bù đề xuất.',
      });
    }

    const normalizedShift = String(makeup_shift).toUpperCase();
    if (!SHIFT_TYPES.includes(normalizedShift)) {
      return res.status(400).json({
        success: false,
        message: 'Khung giờ học bù không hợp lệ (chỉ chấp nhận 6 khung giờ Sáng/Chiều/Tối Ca 1-2).',
      });
    }

    const trimmedReason = String(reason).trim();
    if (trimmedReason.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập lý do báo vắng đột xuất rõ ràng (tối thiểu 3 ký tự).',
      });
    }

    const parsedOriginalDate = parseDateAtNoon(original_date);
    const parsedMakeupDate = parseDateAtNoon(makeup_date);
    if (!parsedOriginalDate || !parsedMakeupDate) {
      return res.status(400).json({
        success: false,
        message: 'Định dạng ngày nghỉ hoặc ngày học bù không hợp lệ.',
      });
    }

    const cls = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        tutor: {
          include: {
            user: true,
            availability_schedules: true,
          },
        },
        student: {
          include: { user: true },
        },
      },
    });

    if (!cls) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học.' });
    }

    if (cls.status === 'CANCELLED' || cls.status === 'COMPLETED') {
      return res.status(400).json({
        success: false,
        message: 'Không thể tạo yêu cầu báo vắng cho lớp học đã kết thúc hoặc đã hủy.',
      });
    }

    const isStudent = cls.student.user_id === req.user.id;
    const isTutor = cls.tutor.user_id === req.user.id;

    if (!isStudent && !isTutor) {
      return res.status(403).json({
        success: false,
        message: 'Chỉ Học sinh hoặc Gia sư phụ trách lớp mới được gửi yêu cầu báo vắng & học bù.',
      });
    }

    // Kiểm tra thứ của makeup_date và makeup_shift phải nằm trong Ma trận lịch rảnh của Gia sư
    const makeupDayOfWeek = getDayOfWeekVN(parsedMakeupDate);
    const tutorSchedules = cls.tutor.availability_schedules || [];
    const isAvailableSlot = tutorSchedules.some(
      (s) => Number(s.day_of_week) === makeupDayOfWeek && s.shift === normalizedShift
    );

    if (!isAvailableSlot) {
      return res.status(400).json({
        success: false,
        message: `Ca học bù đề xuất (${DAY_LABELS[makeupDayOfWeek]} • ${SHIFT_LABELS[normalizedShift]}) không nằm trong Ma trận lịch rảnh của Gia sư. Vui lòng chọn một ca rảnh hợp lệ.`,
      });
    }

    const requesterRole = isStudent ? 'STUDENT' : 'TUTOR';

    const created = await prisma.scheduleChange.create({
      data: {
        class_id: cls.id,
        requester_role: requesterRole,
        original_date: parsedOriginalDate,
        makeup_date: parsedMakeupDate,
        makeup_shift: normalizedShift,
        reason: trimmedReason,
        status: 'PENDING',
      },
    });

    // Gửi thông báo 2 chiều cho bên còn lại kèm link trỏ thẳng tới trang chi tiết lớp học
    if (requesterRole === 'STUDENT') {
      await createNotification({
        userId: cls.tutor.user_id,
        title: `Học sinh báo vắng & đề xuất lịch bù - Lớp ${cls.subject}`,
        message: `Học sinh ${cls.student.user.full_name} xin báo vắng ngày ${formatDateVN(parsedOriginalDate)} (Lý do: ${trimmedReason}) và đề xuất học bù vào ${DAY_LABELS[makeupDayOfWeek]}, ${formatDateVN(parsedMakeupDate)} - Buổi ${SHIFT_LABELS[normalizedShift]}.`,
        link: `/classes/${cls.id}`,
      });
    } else {
      await createNotification({
        userId: cls.student.user_id,
        title: `Gia sư báo vắng & đề xuất lịch bù - Lớp ${cls.subject}`,
        message: `Gia sư ${cls.tutor.user.full_name} xin báo vắng ngày ${formatDateVN(parsedOriginalDate)} (Lý do: ${trimmedReason}) và đề xuất dạy bù vào ${DAY_LABELS[makeupDayOfWeek]}, ${formatDateVN(parsedMakeupDate)} - Buổi ${SHIFT_LABELS[normalizedShift]}.`,
        link: `/classes/${cls.id}`,
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Đã gửi yêu cầu báo vắng & đề xuất lịch học bù! Đang chờ bên còn lại xác nhận.',
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

async function respondScheduleChange(req, res, next) {
  try {
    const changeId = Number(req.params.id);
    if (Number.isNaN(changeId)) {
      return res.status(400).json({ success: false, message: 'ID yêu cầu đổi lịch không hợp lệ.' });
    }

    const nextStatus = String(req.body.status || '').toUpperCase();
    if (!['APPROVED', 'REJECTED'].includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái phản hồi không hợp lệ (chỉ chấp nhận Duyệt hoặc Từ chối).',
      });
    }

    const record = await prisma.scheduleChange.findUnique({
      where: { id: changeId },
      include: {
        class: {
          include: {
            tutor: { include: { user: true } },
            student: { include: { user: true } },
          },
        },
      },
    });

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy yêu cầu báo vắng & học bù.',
      });
    }

    if (record.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: 'Yêu cầu báo vắng & học bù này đã được xử lý trước đó.',
      });
    }

    const cls = record.class;
    const isStudent = cls.student.user_id === req.user.id;
    const isTutor = cls.tutor.user_id === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isStudent && !isTutor && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền xử lý yêu cầu đổi lịch của lớp học này.',
      });
    }

    // Chỉ bên nhận yêu cầu (hoặc Admin) mới được duyệt / từ chối
    const isRecipient =
      isAdmin ||
      (record.requester_role === 'STUDENT' && isTutor) ||
      (record.requester_role === 'TUTOR' && isStudent);

    if (!isRecipient) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không thể tự duyệt yêu cầu của chính mình. Vui lòng chờ bên còn lại phản hồi.',
      });
    }

    const updated = await prisma.scheduleChange.update({
      where: { id: record.id },
      data: { status: nextStatus },
    });

    const recipientUserId =
      record.requester_role === 'STUDENT' ? cls.student.user_id : cls.tutor.user_id;
    const responderRoleLabel = isTutor ? 'Gia sư' : isStudent ? 'Học sinh' : 'Quản trị viên';
    const makeupDay = getDayOfWeekVN(new Date(record.makeup_date));

    await createNotification({
      userId: recipientUserId,
      title:
        nextStatus === 'APPROVED'
          ? `Lịch học bù đã được duyệt - Lớp ${cls.subject}`
          : `Đề xuất lịch học bù chưa được duyệt - Lớp ${cls.subject}`,
      message:
        nextStatus === 'APPROVED'
          ? `${responderRoleLabel} ${req.user.full_name} đã duyệt lịch học bù vào ${DAY_LABELS[makeupDay]}, ${formatDateVN(record.makeup_date)} - Buổi ${SHIFT_LABELS[record.makeup_shift]} (thay cho buổi nghỉ ngày ${formatDateVN(record.original_date)}).`
          : `${responderRoleLabel} ${req.user.full_name} đã từ chối lịch học bù đề xuất ngày ${formatDateVN(record.makeup_date)} - Buổi ${SHIFT_LABELS[record.makeup_shift]}. Bạn có thể gửi lại đề xuất vào khung giờ rảnh khác.`,
      link: `/classes/${cls.id}`,
    });

    return res.json({
      success: true,
      message:
        nextStatus === 'APPROVED'
          ? 'Đã duyệt lịch học bù thành công! Thông báo đã được gửi cho bên yêu cầu.'
          : 'Đã từ chối đề xuất lịch học bù và gửi thông báo phản hồi.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listScheduleChanges,
  createScheduleChange,
  respondScheduleChange,
};
