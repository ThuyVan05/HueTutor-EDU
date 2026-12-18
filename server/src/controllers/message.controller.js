const prisma = require('../config/prisma');

const CHAT_ALLOWED_STATUSES = ['TRIAL', 'ACTIVE', 'COMPLETED'];

function buildCounterpartInfo(cls, currentRole) {
  if (currentRole === 'STUDENT') {
    return {
      user_id: cls.tutor?.user?.id || null,
      full_name: cls.tutor?.user?.full_name || 'Gia sư ĐH Huế',
      role: 'TUTOR',
      avatar_url: cls.tutor?.avatar_url || null,
      verification_status: cls.tutor?.verification_status || null,
      subtitle: cls.tutor?.university || 'Sinh viên Đại học Huế',
    };
  }

  const studentMeta = [
    cls.student?.student_grade || cls.grade_level,
    cls.student?.ward ? `Phường ${cls.student.ward}` : null,
  ]
    .filter(Boolean)
    .join(' • ');

  return {
    user_id: cls.student?.user?.id || null,
    full_name: cls.student?.user?.full_name || 'Học sinh',
    role: 'STUDENT',
    avatar_url: null,
    verification_status: null,
    subtitle: studentMeta || 'Học sinh tại TP. Huế',
  };
}

async function verifyClassChatAccess(classId, user) {
  const numericId = Number(classId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return { errorStatus: 400, errorMessage: 'Mã lớp học không hợp lệ.' };
  }

  const cls = await prisma.class.findUnique({
    where: { id: numericId },
    include: {
      tutor: {
        include: {
          user: { select: { id: true, full_name: true, role: true } },
        },
      },
      student: {
        include: {
          user: { select: { id: true, full_name: true, role: true } },
        },
      },
    },
  });

  if (!cls) {
    return { errorStatus: 404, errorMessage: 'Không tìm thấy lớp học.' };
  }

  const isStudentOfClass = user.role === 'STUDENT' && cls.student?.user_id === user.id;
  const isTutorOfClass = user.role === 'TUTOR' && cls.tutor?.user_id === user.id;

  if (!isStudentOfClass && !isTutorOfClass) {
    return {
      errorStatus: 403,
      errorMessage: 'Bạn không phải Học sinh hoặc Gia sư của lớp học này.',
    };
  }

  if (!CHAT_ALLOWED_STATUSES.includes(cls.status)) {
    return {
      errorStatus: 403,
      errorMessage: 'Chỉ có thể nhắn tin trong các lớp học đã kết nối (Học thử, Đang học hoặc Đã hoàn thành).',
    };
  }

  return { cls };
}

/**
 * GET /api/messages/conversations
 * Lấy danh sách các lớp học đã kết nối (TRIAL, ACTIVE, COMPLETED) kèm tin nhắn cuối & unreadCount
 */
async function listConversations(req, res, next) {
  try {
    const user = req.user;
    let whereClause = { status: { in: CHAT_ALLOWED_STATUSES } };

    if (user.role === 'STUDENT') {
      if (!user.student_profile) {
        return res.json({
          success: true,
          data: { conversations: [], total_unread: 0 },
        });
      }
      whereClause.student_id = user.student_profile.id;
    } else if (user.role === 'TUTOR') {
      if (!user.tutor_profile) {
        return res.json({
          success: true,
          data: { conversations: [], total_unread: 0 },
        });
      }
      whereClause.tutor_id = user.tutor_profile.id;
    } else {
      return res.json({
        success: true,
        data: { conversations: [], total_unread: 0 },
      });
    }

    const classes = await prisma.class.findMany({
      where: whereClause,
      include: {
        tutor: {
          include: {
            user: { select: { id: true, full_name: true, role: true } },
          },
        },
        student: {
          include: {
            user: { select: { id: true, full_name: true, role: true } },
          },
        },
        messages: {
          orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
          take: 1,
          include: {
            sender: { select: { id: true, full_name: true, role: true } },
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    const classIds = classes.map((c) => c.id);
    const unreadMap = new Map();

    if (classIds.length > 0) {
      const unreadGroups = await prisma.classMessage.groupBy({
        by: ['class_id'],
        where: {
          class_id: { in: classIds },
          sender_id: { not: user.id },
          is_read: false,
        },
        _count: { id: true },
      });

      for (const group of unreadGroups) {
        unreadMap.set(group.class_id, group._count.id);
      }
    }

    const conversations = classes
      .map((cls) => {
        const lastMsg = cls.messages?.[0] || null;
        const unreadCount = unreadMap.get(cls.id) || 0;

        return {
          class_id: cls.id,
          subject: cls.subject,
          grade_level: cls.grade_level,
          status: cls.status,
          trial_confirmed: Boolean(cls.trial_confirmed),
          created_at: cls.created_at,
          counterpart: buildCounterpartInfo(cls, user.role),
          last_message: lastMsg
            ? {
                id: lastMsg.id,
                class_id: lastMsg.class_id,
                sender_id: lastMsg.sender_id,
                sender_name: lastMsg.sender?.full_name || '',
                content: lastMsg.content,
                is_read: lastMsg.is_read,
                created_at: lastMsg.created_at,
              }
            : null,
          unread_count: unreadCount,
          unreadCount,
          last_activity_at: lastMsg ? lastMsg.created_at : cls.created_at,
        };
      })
      .sort((a, b) => new Date(b.last_activity_at) - new Date(a.last_activity_at));

    const totalUnread = conversations.reduce((sum, item) => sum + item.unreadCount, 0);

    return res.json({
      success: true,
      data: {
        conversations,
        total_unread: totalUnread,
        totalUnread,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/messages/class/:classId
 * Lấy lịch sử tin nhắn của lớp học và tự động đánh dấu đã đọc tin nhắn của đối phương
 */
async function getClassMessages(req, res, next) {
  try {
    const { cls, errorStatus, errorMessage } = await verifyClassChatAccess(
      req.params.classId,
      req.user
    );

    if (errorStatus) {
      return res.status(errorStatus).json({ success: false, message: errorMessage });
    }

    await prisma.classMessage.updateMany({
      where: {
        class_id: cls.id,
        sender_id: { not: req.user.id },
        is_read: false,
      },
      data: { is_read: true },
    });

    const messages = await prisma.classMessage.findMany({
      where: { class_id: cls.id },
      include: {
        sender: { select: { id: true, full_name: true, role: true } },
      },
      orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
    });

    return res.json({
      success: true,
      data: {
        class_info: {
          id: cls.id,
          subject: cls.subject,
          grade_level: cls.grade_level,
          status: cls.status,
          trial_confirmed: Boolean(cls.trial_confirmed),
        },
        counterpart: buildCounterpartInfo(cls, req.user.role),
        messages,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/messages/class/:classId
 * Gửi tin nhắn mới trong lớp học
 */
async function sendClassMessage(req, res, next) {
  try {
    const { cls, errorStatus, errorMessage } = await verifyClassChatAccess(
      req.params.classId,
      req.user
    );

    if (errorStatus) {
      return res.status(errorStatus).json({ success: false, message: errorMessage });
    }

    const rawContent = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    if (!rawContent) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập nội dung tin nhắn.',
      });
    }

    if (rawContent.length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Nội dung tin nhắn không được vượt quá 2000 ký tự.',
      });
    }

    const message = await prisma.classMessage.create({
      data: {
        class_id: cls.id,
        sender_id: req.user.id,
        content: rawContent,
        is_read: false,
      },
      include: {
        sender: { select: { id: true, full_name: true, role: true } },
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Gửi tin nhắn thành công.',
      data: { message },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listConversations,
  getClassMessages,
  sendClassMessage,
};
