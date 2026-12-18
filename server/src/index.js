require('dotenv').config();
const app = require('./app');
const prisma = require('./config/prisma');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await prisma.$connect();
    console.log('✅ Đã kết nối cơ sở dữ liệu PostgreSQL thành công.');
  } catch (err) {
    console.warn(
      '⚠️ Chưa kết nối được PostgreSQL ngay lúc khởi động (hãy kiểm tra dịch vụ PostgreSQL và chạy prisma migrate):',
      err.message
    );
  }

  app.listen(PORT, () => {
    console.log(`🚀 Hue Tutor Server đang chạy tại: http://localhost:${PORT}`);
    console.log(`📌 API Health Check: http://localhost:${PORT}/api/health`);
  });
}

startServer();

