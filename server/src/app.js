const express = require('express');
const cors = require('cors');
const constants = require('./config/constants');
const errorHandler = require('./middlewares/error.middleware');
const { AVATARS_DIR } = require('./middlewares/upload.middleware');

const authRoutes = require('./routes/auth.routes');
const tutorRoutes = require('./routes/tutor.routes');
const studentRoutes = require('./routes/student.routes');
const requestRoutes = require('./routes/request.routes');
const classRoutes = require('./routes/class.routes');
const attendanceRoutes = require('./routes/attendance.routes');
const reviewRoutes = require('./routes/review.routes');
const notificationRoutes = require('./routes/notification.routes');
const adminRoutes = require('./routes/admin.routes');
const chatRoutes = require('./routes/chat.routes');
const messageRoutes = require('./routes/message.routes');

const app = express();

const allowedOrigins = Array.from(
  new Set(
    [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map((u) => u.trim()) : []),
    ].filter(Boolean)
  )
);

const corsOptions = {
  origin(origin, callback) {
    // Cho phép requests không có Origin (Postman/curl/server-to-server) và các origin Vite local
    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      /^http:\/\/(localhost|127\.0\.0\.1):517\d$/.test(origin)
    ) {
      return callback(null, true);
    }
    return callback(new Error(`Origin không được phép bởi CORS: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// Lưu ý bảo mật: CHỈ mở static cho ảnh đại diện công khai /uploads/avatars.
// KHÔNG BAO GIỜ mở express.static cho thư mục uploads/private_cards/.
app.use('/uploads/avatars', express.static(AVATARS_DIR));

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    message: 'Hue University Tutor Connect API đang hoạt động bình thường.',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/metadata', (_req, res) => {
  res.json({
    success: true,
    data: constants,
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/tutors', tutorRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/messages', messageRoutes);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Không tìm thấy đường dẫn API yêu cầu.',
  });
});

app.use(errorHandler);

module.exports = app;

