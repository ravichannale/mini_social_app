const multer = require('multer');
const { ALLOWED_MIME, MAX_BYTES } = require('../utils/imageStorage');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME.has(file.mimetype)) {
    const error = new Error('Invalid image type. Use JPEG, PNG, GIF, or WebP.');
    error.statusCode = 400;
    return cb(error);
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_BYTES }
});

module.exports = upload;
