const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const prisma = require('../config/prisma');
const { checkStudentProfileComplete } = require('../utils/studentProfile.util');

const JWT_SECRET = process.env.JWT_SECRET || 'hue_tutor_secret_key_2026';
const TUTOR_EDU_EMAIL_ERROR =
  'Tài khoản Gia sư bắt buộc sử dụng Email sinh viên có đuôi .edu.vn (VD: @hce.edu.vn, @hueuni.edu.vn)';

function signToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash, ...safeUser } = user;
  return {
    ...safeUser,
    isProfileComplete: checkStudentProfileComplete(safeUser, safeUser.student_profile),
  };
}

function isEduVnEmail(email) {
  return typeof email === 'string' && email.trim().toLowerCase().endsWith('.edu.vn');
}

async function register(req, res, next) {
  try {
    const {
      email,
      password,
      full_name,
      phone,
      role = 'STUDENT',
      ward,
      address,
      student_grade,
      university,
      major,
    } = req.body;

    if (!email || !password || !full_name) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu phải có ít nhất 6 ký tự.',
      });
    }

    const allowedRegisterRoles = ['STUDENT', 'TUTOR'];
    const safeRole = allowedRegisterRoles.includes(role) ? role : 'STUDENT';
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Email này đã được đăng ký trong hệ thống.',
      });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const createdUser = await prisma.user.create({
      data: {
        email: normalizedEmail,
        password_hash,
        full_name: full_name.trim(),
        phone: phone ? phone.trim() : null,
        role: safeRole,
        ...(safeRole === 'STUDENT'
          ? {
              student_profile: {
                create: {
                  ward: ward || 'Thuận Hóa',
                  address: address || '',
                  student_grade: student_grade || 'Lớp 10',
                },
              },
            }
          : {
              tutor_profile: {
                create: {
                  university: university || 'ĐH Sư phạm - ĐH Huế',
                  major: major || '',
                  student_email: isEduVnEmail(normalizedEmail) ? normalizedEmail : null,
                  verification_status: 'UNVERIFIED',
                },
              },
            }),
      },
      include: {
        tutor_profile: {
          include: { availability_schedules: true },
        },
        student_profile: true,
      },
    });

    const token = signToken(createdUser);

    return res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản thành công.',
      data: {
        token,
        user: sanitizeUser(createdUser),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập email và mật khẩu.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      include: {
        tutor_profile: {
          include: { availability_schedules: true },
        },
        student_profile: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác.',
      });
    }

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: 'Tài khoản của bạn đang bị khóa. Vui lòng liên hệ Quản trị viên.',
      });
    }

    if (!user.password_hash) {
      return res.status(400).json({
        success: false,
        message: 'Tài khoản này được tạo qua Google. Vui lòng bấm "Tiếp tục với Google" để đăng nhập.',
      });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác.',
      });
    }

    const token = signToken(user);

    return res.json({
      success: true,
      message: 'Đăng nhập thành công.',
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function googleAuth(req, res, next) {
  try {
    const { credential, role } = req.body;
    const googleClientId = process.env.GOOGLE_CLIENT_ID;

    if (!googleClientId) {
      return res.status(500).json({
        success: false,
        message: 'Hệ thống chưa cấu hình GOOGLE_CLIENT_ID.',
      });
    }

    if (!credential) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu mã xác thực Google (credential).',
      });
    }

    const oauthClient = new OAuth2Client(googleClientId);
    let payload;
    try {
      const ticket = await oauthClient.verifyIdToken({
        idToken: credential,
        audience: googleClientId,
      });
      payload = ticket.getPayload();
    } catch (_verifyErr) {
      return res.status(401).json({
        success: false,
        message: 'Mã xác thực Google không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.',
      });
    }

    if (!payload || !payload.email || !payload.sub) {
      return res.status(400).json({
        success: false,
        message: 'Không thể lấy thông tin email từ tài khoản Google.',
      });
    }

    const normalizedEmail = payload.email.trim().toLowerCase();
    const googleId = payload.sub;
    const fullName = (payload.name || normalizedEmail.split('@')[0]).trim();
    const picture = payload.picture || null;

    let user = await prisma.user.findFirst({
      where: {
        OR: [{ google_id: googleId }, { email: normalizedEmail }],
      },
      include: {
        tutor_profile: {
          include: { availability_schedules: true },
        },
        student_profile: true,
      },
    });

    let isNewUser = false;

    if (user) {
      if (!user.is_active) {
        return res.status(403).json({
          success: false,
          message: 'Tài khoản của bạn đang bị khóa. Vui lòng liên hệ Quản trị viên.',
        });
      }

      // Ràng buộc bắt buộc cho tài khoản TUTOR khi đăng nhập Google
      if (user.role === 'TUTOR' && !isEduVnEmail(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: TUTOR_EDU_EMAIL_ERROR,
        });
      }

      // Liên kết google_id nếu tài khoản trước đây tạo bằng email/mật khẩu
      if (!user.google_id) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { google_id: googleId },
          include: {
            tutor_profile: {
              include: { availability_schedules: true },
            },
            student_profile: true,
          },
        });
      }

      // Cập nhật student_email / avatar_url cho Gia sư nếu còn trống
      if (user.role === 'TUTOR' && user.tutor_profile) {
        const tutorUpdates = {};
        if (!user.tutor_profile.student_email && isEduVnEmail(normalizedEmail)) {
          tutorUpdates.student_email = normalizedEmail;
        }
        if (!user.tutor_profile.avatar_url && picture) {
          tutorUpdates.avatar_url = picture;
        }
        if (Object.keys(tutorUpdates).length > 0) {
          await prisma.tutorProfile.update({
            where: { id: user.tutor_profile.id },
            data: tutorUpdates,
          });
          user = await prisma.user.findUnique({
            where: { id: user.id },
            include: {
              tutor_profile: {
                include: { availability_schedules: true },
              },
              student_profile: true,
            },
          });
        }
      }
    } else {
      // Người dùng mới đăng ký qua Google
      const requestedRole = String(role || 'STUDENT').toUpperCase();
      const targetRole = requestedRole === 'TUTOR' ? 'TUTOR' : 'STUDENT';

      // Ràng buộc nghiệp vụ bắt buộc: Gia sư mới bắt buộc email .edu.vn
      if (targetRole === 'TUTOR' && !isEduVnEmail(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: TUTOR_EDU_EMAIL_ERROR,
        });
      }

      isNewUser = true;
      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          google_id: googleId,
          password_hash: null,
          full_name: fullName,
          role: targetRole,
          is_active: true,
          ...(targetRole === 'TUTOR'
            ? {
                tutor_profile: {
                  create: {
                    student_email: normalizedEmail,
                    avatar_url: picture,
                    university: 'ĐH Sư phạm - ĐH Huế',
                    verification_status: 'UNVERIFIED',
                  },
                },
              }
            : {
                student_profile: {
                  create: {
                    ward: null,
                    address: '',
                    student_grade: null,
                  },
                },
              }),
        },
        include: {
          tutor_profile: {
            include: { availability_schedules: true },
          },
          student_profile: true,
        },
      });
    }

    const token = signToken(user);

    return res.status(isNewUser ? 201 : 200).json({
      success: true,
      message: isNewUser
        ? user.role === 'TUTOR'
          ? 'Đăng ký Gia sư sinh viên bằng Google (.edu.vn) thành công! Hãy hoàn thiện hồ sơ và tải ảnh thẻ sinh viên.'
          : 'Đăng ký tài khoản Học sinh bằng Google thành công!'
        : 'Đăng nhập bằng Google thành công.',
      data: {
        token,
        user: sanitizeUser(user),
        is_new_user: isNewUser,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        tutor_profile: {
          include: { availability_schedules: true },
        },
        student_profile: true,
      },
    });

    return res.json({
      success: true,
      data: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

async function updateMe(req, res, next) {
  try {
    const { full_name, phone } = req.body;
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(full_name ? { full_name: full_name.trim() } : {}),
        ...(phone !== undefined ? { phone: phone ? phone.trim() : null } : {}),
      },
      include: {
        tutor_profile: {
          include: { availability_schedules: true },
        },
        student_profile: true,
      },
    });

    return res.json({
      success: true,
      message: 'Cập nhật thông tin tài khoản thành công.',
      data: sanitizeUser(updated),
    });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { current_password, new_password, confirm_password } = req.body || {};

    if (!current_password || !new_password) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.',
      });
    }

    if (typeof new_password !== 'string' || new_password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu mới phải có tối thiểu 6 ký tự.',
      });
    }

    if (confirm_password !== undefined && confirm_password !== new_password) {
      return res.status(400).json({
        success: false,
        message: 'Xác nhận mật khẩu mới không trùng khớp.',
      });
    }

    if (current_password === new_password) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu mới phải khác mật khẩu hiện tại.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, email: true, role: true, password_hash: true },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tài khoản người dùng.',
      });
    }

    if (!user.password_hash) {
      return res.status(400).json({
        success: false,
        message: 'Tài khoản này đăng nhập bằng Google nên chưa thiết lập mật khẩu truyền thống.',
      });
    }

    const isMatch = await bcrypt.compare(current_password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu hiện tại không chính xác.',
      });
    }

    const newHash = await bcrypt.hash(new_password, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { password_hash: newHash },
    });

    return res.json({
      success: true,
      message: 'Đổi mật khẩu thành công! Mật khẩu mới đã được mã hóa an toàn.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  googleAuth,
  getMe,
  updateMe,
  changePassword,
};
