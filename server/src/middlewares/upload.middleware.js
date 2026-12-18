const multer = require('multer');
const path = require('path');
const fs = require('fs');

const PRIVATE_CARDS_DIR = path.join(__dirname, '..', '..', 'uploads', 'private_cards');
const AVATARS_DIR = path.join(__dirname, '..', '..', 'uploads', 'avatars');

if (!fs.existsSync(PRIVATE_CARDS_DIR)) {
  fs.mkdirSync(PRIVATE_CARDS_DIR, { recursive: true });
}
if (!fs.existsSync(AVATARS_DIR)) {
  fs.mkdirSync(AVATARS_DIR, { recursive: true });
}

const allowedMimeTypes = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/svg+xml',
];

function createImageFilter(label) {
  return (_req, file, cb) => {
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Chỉ chấp nhận tệp hình ảnh ${label} (JPG, PNG, WEBP, SVG).`), false);
    }
  };
}

const studentCardStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, PRIVATE_CARDS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const safeUserId = req.user ? req.user.id : 'anon';
    const uniqueSuffix = `${Date.now()}_${Math.round(Math.random() * 1e6)}`;
    cb(null, `card_u${safeUserId}_${uniqueSuffix}${ext}`);
  },
});

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, AVATARS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const safeUserId = req.user ? req.user.id : 'anon';
    const uniqueSuffix = `${Date.now()}_${Math.round(Math.random() * 1e6)}`;
    cb(null, `avatar_u${safeUserId}_${uniqueSuffix}${ext}`);
  },
});

const uploadStudentCard = multer({
  storage: studentCardStorage,
  fileFilter: createImageFilter('thẻ sinh viên'),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
});

const uploadAvatar = multer({
  storage: avatarStorage,
  fileFilter: createImageFilter('ảnh đại diện'),
  limits: {
    fileSize: 3 * 1024 * 1024, // 3MB
  },
});

module.exports = {
  uploadStudentCard,
  uploadAvatar,
  PRIVATE_CARDS_DIR,
  AVATARS_DIR,
};
