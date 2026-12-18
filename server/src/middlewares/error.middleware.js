const multer = require('multer');

function errorHandler(err, _req, res, _next) {
  console.error('[API Error]:', err);

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'Kích thước ảnh thẻ sinh viên vượt quá giới hạn 5MB.',
      });
    }
    return res.status(400).json({
      success: false,
      message: `Lỗi tải tệp lên: ${err.message}`,
    });
  }

  if (err.code === 'P2002') {
    const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : err.meta?.target || '';
    if (target.includes('student_code')) {
      return res.status(409).json({
        success: false,
        message: 'Mã số sinh viên này đã được đăng ký bởi một tài khoản khác (chống trùng lặp thẻ sinh viên).',
      });
    }
    if (target.includes('email')) {
      return res.status(409).json({
        success: false,
        message: 'Địa chỉ email này đã được sử dụng.',
      });
    }
    if (target.includes('class_id')) {
      return res.status(409).json({
        success: false,
        message: 'Bản ghi cho lớp học này đã tồn tại.',
      });
    }
    return res.status(409).json({
      success: false,
      message: 'Dữ liệu bị trùng lặp với bản ghi đã tồn tại.',
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'Không tìm thấy bản ghi dữ liệu yêu cầu.',
    });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.message || 'Đã xảy ra lỗi hệ thống nội bộ.',
  });
}

module.exports = errorHandler;

