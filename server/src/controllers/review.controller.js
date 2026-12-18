const prisma = require('../config/prisma');
const { createNotification, notifyAdmins } = require('../services/notification.service');

async function recalculateReputationScore(userId) {
  const agg = await prisma.review.aggregate({
    where: {
      reviewee_id: userId,
      is_hidden: false,
    },
    _avg: { rating: true },
    _count: { id: true },
  });

  const totalReviews = agg._count.id || 0;
  const avg = totalReviews > 0 ? Number(Number(agg._avg.rating || 0).toFixed(1)) : 0;

  await prisma.tutorProfile.updateMany({
    where: { user_id: userId },
    data: {
      reputation_score: avg,
      total_reviews: totalReviews,
    },
  });

  await prisma.studentProfile.updateMany({
    where: { user_id: userId },
    data: { reputation_score: avg },
  });

  return { avg, totalReviews };
}

async function listClassReviews(req, res, next) {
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
        reviews: {
          where: { is_hidden: false },
          orderBy: { created_at: 'desc' },
          include: {
            reviewer: { select: { id: true, full_name: true, role: true } },
            reviewee: { select: { id: true, full_name: true, role: true } },
          },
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
        message: 'Bạn không có quyền xem lịch sử đánh giá của lớp học này.',
      });
    }

    return res.json({
      success: true,
      data: cls.reviews,
    });
  } catch (err) {
    next(err);
  }
}

async function createReview(req, res, next) {
  try {
    const classId = Number(req.params.classId);
    const { rating, comment, review_type = 'PERIODIC', period_label } = req.body;

    const numericRating = Number(rating);
    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Điểm đánh giá uy tín phải nằm trong khoảng từ 1 đến 5 sao.',
      });
    }

    if (!comment || comment.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập nhận xét chi tiết (tối thiểu 5 ký tự).',
      });
    }

    const normalizedType = ['PERIODIC', 'FINAL'].includes(String(review_type).toUpperCase())
      ? String(review_type).toUpperCase()
      : 'PERIODIC';

    const cls = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        tutor: { include: { user: true } },
        student: { include: { user: true } },
        attendance_logs: true,
      },
    });

    if (!cls) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lớp học.' });
    }

    if (cls.status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: 'Không thể gửi đánh giá cho lớp học đã bị hủy.',
      });
    }

    const isStudent = cls.student.user_id === req.user.id;
    const isTutor = cls.tutor.user_id === req.user.id;

    if (!isStudent && !isTutor) {
      return res.status(403).json({
        success: false,
        message: 'Chỉ thành viên tham gia lớp học mới có quyền gửi đánh giá.',
      });
    }

    // Nghiệp vụ cốt lõi: Cho phép đánh giá định kỳ / tổng kết ngay khi lớp có >= 1 buổi CONFIRMED
    // (áp dụng cho cả lớp đang ACTIVE, TRIAL có buổi xác nhận, và lớp COMPLETED).
    const confirmedCount = cls.attendance_logs.filter((a) => a.status === 'CONFIRMED').length;
    if (confirmedCount < 1) {
      return res.status(400).json({
        success: false,
        message:
          'Tính năng đánh giá gia sư chỉ được mở khóa khi lớp học có ít nhất 1 buổi điểm danh đã xác nhận.',
      });
    }

    // Chỉ giới hạn tối đa 1 phiếu đánh giá TỔNG KẾT (FINAL) cho mỗi người trong 1 lớp;
    // Đánh giá ĐỊNH KỲ (PERIODIC) được phép gửi nhiều lần theo từng đợt / tháng học.
    if (normalizedType === 'FINAL') {
      const existingFinal = await prisma.review.findFirst({
        where: {
          class_id: cls.id,
          reviewer_id: req.user.id,
          review_type: 'FINAL',
        },
      });

      if (existingFinal) {
        return res.status(409).json({
          success: false,
          message:
            'Bạn đã gửi đánh giá tổng kết cho khóa học này rồi. Bạn vẫn có thể gửi thêm đánh giá định kỳ nếu cần.',
        });
      }
    }

    let resolvedLabel = period_label ? String(period_label).trim() : '';
    if (!resolvedLabel) {
      if (normalizedType === 'FINAL') {
        resolvedLabel = 'Tổng kết khóa học';
      } else {
        const prevPeriodicCount = await prisma.review.count({
          where: {
            class_id: cls.id,
            reviewer_id: req.user.id,
            review_type: 'PERIODIC',
          },
        });
        const now = new Date();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();
        resolvedLabel = `Định kỳ đợt ${prevPeriodicCount + 1} — Tháng ${month}/${year}`;
      }
    }

    const revieweeId = isStudent ? cls.tutor.user_id : cls.student.user_id;

    const created = await prisma.review.create({
      data: {
        class_id: cls.id,
        reviewer_id: req.user.id,
        reviewee_id: revieweeId,
        review_type: normalizedType,
        period_label: resolvedLabel,
        rating: numericRating,
        comment: comment.trim(),
      },
      include: {
        reviewer: { select: { id: true, full_name: true, role: true } },
        reviewee: { select: { id: true, full_name: true, role: true } },
      },
    });

    const { avg: newScore, totalReviews } = await recalculateReputationScore(revieweeId);

    const typeText = normalizedType === 'FINAL' ? 'đánh giá tổng kết khóa học' : 'đánh giá định kỳ';

    await createNotification({
      userId: revieweeId,
      title: `Bạn nhận được ${typeText} (${numericRating} sao)`,
      message: `${req.user.full_name} vừa gửi ${typeText} "${resolvedLabel}" cho lớp ${cls.subject}. Điểm đánh giá hiện tại: ${newScore.toFixed(1)}/5 (${totalReviews} đánh giá).`,
      link: `/classes/${cls.id}`,
    });

    return res.status(201).json({
      success: true,
      message:
        normalizedType === 'FINAL'
          ? 'Gửi đánh giá tổng kết khóa học thành công!'
          : `Gửi đánh giá định kỳ (${resolvedLabel}) thành công!`,
      data: {
        review: created,
        updated_reputation_score: newScore,
        rating_avg: newScore,
        total_reviews: totalReviews,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function reportReview(req, res, next) {
  try {
    const reviewId = Number(req.params.id);
    const { report_reason } = req.body;

    if (!report_reason || !report_reason.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập lý do báo cáo đánh giá vi phạm.',
      });
    }

    const updated = await prisma.review.update({
      where: { id: reviewId },
      data: { report_reason: report_reason.trim() },
    });

    await notifyAdmins({
      title: 'Có báo cáo đánh giá cần kiểm duyệt',
      message: `Người dùng ${req.user.full_name} vừa báo cáo đánh giá #${reviewId}: "${report_reason.trim()}".`,
      link: '/admin/reviews',
    });

    return res.json({
      success: true,
      message: 'Đã gửi báo cáo vi phạm tới Quản trị viên.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listClassReviews,
  createReview,
  reportReview,
  recalculateReputationScore,
};
