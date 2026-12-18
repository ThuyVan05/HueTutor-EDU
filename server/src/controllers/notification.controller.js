const prisma = require('../config/prisma');

async function listMyNotifications(req, res, next) {
  try {
    const notifications = await prisma.notification.findMany({
      where: { user_id: req.user.id },
      orderBy: { created_at: 'desc' },
      take: 30,
    });

    const unreadCount = notifications.filter((n) => !n.is_read).length;

    return res.json({
      success: true,
      data: {
        notifications,
        unread_count: unreadCount,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function markNotificationRead(req, res, next) {
  try {
    const notifId = Number(req.params.id);
    await prisma.notification.updateMany({
      where: { id: notifId, user_id: req.user.id },
      data: { is_read: true },
    });

    return res.json({
      success: true,
      message: 'Đã đánh dấu đã đọc.',
    });
  } catch (err) {
    next(err);
  }
}

async function markAllNotificationsRead(req, res, next) {
  try {
    await prisma.notification.updateMany({
      where: { user_id: req.user.id, is_read: false },
      data: { is_read: true },
    });

    return res.json({
      success: true,
      message: 'Đã đánh dấu tất cả thông báo là đã đọc.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};

