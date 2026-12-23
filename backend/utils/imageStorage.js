const cloudinary = require('../config/cloudinary');

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

const validateImageFile = (file) => {
  if (!file) return { ok: true };
  if (!ALLOWED_MIME.has(file.mimetype)) {
    return { ok: false, message: 'Invalid image type. Use JPEG, PNG, GIF, or WebP.' };
  }
  if (file.size > MAX_BYTES) {
    return { ok: false, message: 'Image is too large. Maximum size is 2 MB.' };
  }
  return { ok: true };
};

/**
 * Stores an image in Cloudinary when credentials are present.
 * Falls back to a data URL for local/test environments so tests and
 * offline development still work without a Cloudinary account.
 * Data URLs are not recommended for production-scale traffic.
 */
const persistImage = async (file) => {
  if (!file) return '';

  const configured =
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET;

  if (configured) {
    const uploaded = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'mini-social',
          resource_type: 'image'
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(file.buffer);
    });
    return uploaded.secure_url;
  }

  const base64 = file.buffer.toString('base64');
  return `data:${file.mimetype};base64,${base64}`;
};

module.exports = {
  ALLOWED_MIME,
  MAX_BYTES,
  validateImageFile,
  persistImage
};
