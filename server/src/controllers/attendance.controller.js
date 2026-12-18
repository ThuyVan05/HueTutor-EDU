const prisma = require('../config/prisma');
const { createNotification } = require('../services/notification.service');

function toLocalDateKey(dateInput) {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    return dateInput.trim();
  }
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function createAttendanceLog(req, res, next) {
  try {
    const classId = Number(req.params.classId);
    const {
      session_date,
      duration_hours = 1.5,
      lesson_content,
      student_progress = '',
    } = req.body || {};

    if (!session_date || !lesson_content || !String(lesson_content).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn ngày giảng dạy và nhập nội dung bài dạy.',
      });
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

    if (req.user.role !== 'ADMIN' && cls.tutor.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Chỉ gia sư phụ trách lớp học mới được tạo phiếu điểm danh buổi dạy.',
      });
    }

    if (cls.status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: 'Không thể tạo điểm danh cho lớp học đã hủy.',
      });
    }

    const targetDateKey = toLocalDateKey(session_date || new Date());
    if (!targetDateKey) {
      return res.status(400).json({
        success: false,
        message: 'Ngày giảng dạy không hợp lệ.',
      });
    }

    const existingLogs = await prisma.attendanceLog.findMany({
      where: { class_id: cls.id },
      select: { id: true, session_date: true, is_trial: true },
    });

    const isDuplicateDate = existingLogs.some(
      (item) => toLocalDateKey(item.session_date) === targetDateKey
    );

    if (isDuplicateDate) {
      const [y, m, d] = targetDateKey.split('-');
      return res.status(409).json({
        success: false,
        message: `Lớp học đã có phiếu điểm danh trong ngày ${d}/${m}/${y}. Vui lòng chọn ngày khác để tránh trùng lặp.`,
      });
    }

    // Quy tắc vòng đời 3 giai đoạn:
    // - Khi lớp đang ở trạng thái TRIAL: tự động gắn is_trial = true (Buổi học thử • Miễn phí 0đ).
    // - Khi lớp đã chuyển sang ACTIVE (hoặc COMPLETED): is_trial = false (tính tiền học phí bình thường).
    if (cls.status === 'TRIAL' && !cls.trial_confirmed) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng bấm "Xác nhận lịch dạy thử" trước khi tạo phiếu điểm danh buổi học thử.',
      });
    }

    const isTrialSession = cls.status === 'TRIAL';

    const parsedDate =
      typeof session_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(session_date.trim())
        ? new Date(`${session_date.trim()}T12:00:00`)
        : session_date
          ? new Date(session_date)
          : new Date();
    const hours = Number(duration_hours) > 0 ? Number(duration_hours) : 1.5;

    const log = await prisma.attendanceLog.create({
      data: {
        class_id: cls.id,
        session_date: parsedDate,
        duration_hours: hours,
        lesson_content: String(lesson_content).trim(),
        student_progress: student_progress ? String(student_progress).trim() : '',
        is_trial: isTrialSession,
        status: 'PENDING_CONFIRM',
      },
    });

    await createNotification({
      userId: cls.student.user_id,
      title: isTrialSession
        ? `Phiếu điểm danh Buổi học thử (Miễn phí) - Lớp ${cls.subject}`
        : `Phiếu điểm danh mới - Lớp ${cls.subject}`,
      message: isTrialSession
        ? `Gia sư ${cls.tutor.user.full_name} vừa ghi nhận Buổi học thử miễn phí (${hours} giờ, không tính học phí). Vui lòng kiểm tra và xác nhận.`
        : `Gia sư ${cls.tutor.user.full_name} vừa ghi nhận buổi dạy (${hours} giờ). Vui lòng kiểm tra và xác nhận.`,
      link: `/classes/${cls.id}`,
    });

    return res.status(201).json({
      success: true,
      message: isTrialSession
        ? 'Đã tạo phiếu điểm danh Buổi học thử (Miễn phí 0đ)! Đang chờ Học sinh xác nhận.'
        : 'Tạo phiếu điểm danh buổi dạy thành công! Đang chờ Học sinh xác nhận.',
      data: log,
    });
  } catch (err) {
    next(err);
  }
}

async function confirmAttendanceLog(req, res, next) {
  try {
    const logId = Number(req.params.id);
    const { status } = req.body;

    if (!['CONFIRMED', 'DISPUTED'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái xác nhận chỉ chấp nhận CONFIRMED hoặc DISPUTED.',
      });
    }

    const log = await prisma.attendanceLog.findUnique({
      where: { id: logId },
      include: {
        class: {
          include: {
            student: { include: { user: true } },
            tutor: { include: { user: true } },
          },
        },
      },
    });

    if (!log) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phiếu điểm danh.' });
    }

    if (req.user.role !== 'ADMIN' && log.class.student.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Chỉ Học sinh của lớp học mới có quyền xác nhận hoặc khiếu nại điểm danh.',
      });
    }

    const updated = await prisma.attendanceLog.update({
      where: { id: log.id },
      data: { status },
    });

    await createNotification({
      userId: log.class.tutor.user_id,
      title:
        status === 'CONFIRMED'
          ? `Học sinh đã xác nhận buổi dạy (${log.class.subject})`
          : `Học sinh phản hồi cần đối soát điểm danh (${log.class.subject})`,
      message:
        status === 'CONFIRMED'
          ? log.is_trial
            ? `Buổi học thử (Miễn phí) ngày ${new Date(log.session_date).toLocaleDateString('vi-VN')} đã được học sinh xác nhận (không tính vào học phí).`
            : `Buổi học ngày ${new Date(log.session_date).toLocaleDateString('vi-VN')} đã được học sinh xác nhận và cộng vào bảng kê học phí.`
          : `Học sinh đánh dấu cần đối soát lại buổi học ngày ${new Date(log.session_date).toLocaleDateString('vi-VN')}.`,
      link: `/classes/${log.class_id}`,
    });

    return res.json({
      success: true,
      message:
        status === 'CONFIRMED'
          ? log.is_trial
            ? 'Đã xác nhận Buổi học thử (Miễn phí 0đ) thành công!'
            : 'Đã xác nhận buổi học thành công! Bảng kê tạm tính học phí đã được cập nhật.'
          : 'Đã ghi nhận trạng thái cần đối soát cho buổi học này.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createAttendanceLog,
  confirmAttendanceLog,
};

