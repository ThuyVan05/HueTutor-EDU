const prisma = require('../config/prisma');

async function createNotification({ userId, title, message, link = null }) {
  try {
    return await prisma.notification.create({
      data: {
        user_id: userId,
        title,
        message,
        link,
      },
    });
  } catch (err) {
    console.error('[NotificationService] Lỗi tạo thông báo:', err.message);
    return null;
  }
}

async function notifyAdmins({ title, message, link = '/admin/verifications' }) {
  try {
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN', is_active: true },
      select: { id: true },
    });

    if (admins.length === 0) return [];

    await prisma.notification.createMany({
      data: admins.map((admin) => ({
        user_id: admin.id,
        title,
        message,
        link,
      })),
    });

    return admins;
  } catch (err) {
    console.error('[NotificationService] Lỗi gửi thông báo cho Admin:', err.message);
    return [];
  }
}

module.exports = {
  createNotification,
  notifyAdmins,
};

