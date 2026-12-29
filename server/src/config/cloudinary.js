// ============================================================
// Cloud Image Upload Service (config/cloudinary.js)
// Priority Order:
//   1. ImageKit CDN (fast, active — ik.imagekit.io)
//   2. Local /uploads/ folder (sirf dev fallback)
//   3. Cloudinary (legacy optional fallback)
// ============================================================

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cloudinary = require('cloudinary').v2;
const { AppError } = require('../middleware/errorHandler');

const UPLOADS_ROOT = path.join(__dirname, '..', '..', 'uploads');

const isImageKitConfigured = () =>
  Boolean(
    process.env.IMAGEKIT_PUBLIC_KEY &&
      process.env.IMAGEKIT_PRIVATE_KEY &&
      process.env.IMAGEKIT_URL_ENDPOINT
  );

const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

const getUploadProvider = () => {
  if (isImageKitConfigured()) return 'imagekit';
  if (isCloudinaryConfigured()) return 'cloudinary';
  if (process.env.NODE_ENV !== 'production') return 'local-dev';
  return 'disabled';
};

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

const guessExt = (mimeType = '') => {
  if (mimeType.includes('png')) return '.png';
  if (mimeType.includes('webp')) return '.webp';
  if (mimeType.includes('pdf')) return '.pdf';
  return '.jpg';
};

const uploadBufferToImageKit = async (buffer, folder = 'sevasetu', mimeType = 'image/jpeg') => {
  const privateKey = String(process.env.IMAGEKIT_PRIVATE_KEY).trim();
  const authHeader = `Basic ${Buffer.from(`${privateKey}:`).toString('base64')}`;
  const cleanFolder = `/${String(folder).replace(/^\/+|\/+$/g, '')}`;
  const fileName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${guessExt(mimeType)}`;

  const formData = new FormData();
  formData.append('file', new Blob([buffer], { type: mimeType || 'application/octet-stream' }), fileName);
  formData.append('fileName', fileName);
  formData.append('folder', cleanFolder);
  formData.append('useUniqueFileName', 'true');

  const res = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
    method: 'POST',
    headers: {
      Authorization: authHeader,
    },
    body: formData,
    signal: AbortSignal.timeout(20000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new AppError(`ImageKit upload failed (${res.status}): ${errText.slice(0, 180)}`, 502);
  }

  const data = await res.json();
  return {
    url: data.url,
    publicId: `imagekit:${data.fileId}`,
    format: data.fileType || guessExt(mimeType).replace('.', ''),
    resourceType: 'imagekit',
  };
};

const deleteFromImageKit = async (fileId) => {
  if (!fileId || !isImageKitConfigured()) return null;
  const privateKey = String(process.env.IMAGEKIT_PRIVATE_KEY).trim();
  const authHeader = `Basic ${Buffer.from(`${privateKey}:`).toString('base64')}`;
  try {
    await fetch(`https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
      headers: { Authorization: authHeader },
      signal: AbortSignal.timeout(10000),
    });
  } catch (err) {
    console.warn('ImageKit delete failed:', err.message);
  }
  return null;
};

const saveLocallyFallback = (buffer, folder = 'sevasetu', mimeType = 'image/jpeg') => {
  const safeFolder = String(folder).replace(/[^a-zA-Z0-9/_-]/g, '');
  const targetDir = path.join(UPLOADS_ROOT, safeFolder);
  fs.mkdirSync(targetDir, { recursive: true });
  const fileName = `${Date.now()}-${crypto.randomBytes(5).toString('hex')}${guessExt(mimeType)}`;
  const fullPath = path.join(targetDir, fileName);
  fs.writeFileSync(fullPath, buffer);
  const publicId = `local:${safeFolder}/${fileName}`;
  const baseUrl = (process.env.SERVER_PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/+$/, '');
  return {
    url: `${baseUrl}/uploads/${safeFolder}/${fileName}`,
    publicId,
    format: guessExt(mimeType).replace('.', ''),
    resourceType: 'local',
  };
};

const uploadBufferToCloudinary = (buffer, folder = 'sevasetu', resourceType = 'auto', mimeType = 'image/jpeg') => {
  // 1. Prefer ImageKit CDN when configured
  if (isImageKitConfigured()) {
    return uploadBufferToImageKit(buffer, folder, mimeType);
  }

  // 2. Fall back to local /uploads/ in dev when neither ImageKit nor Cloudinary is configured
  if (!isCloudinaryConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      throw new AppError(
        'Cloud image storage is not configured. Please set IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT in server/.env.',
        503
      );
    }
    return Promise.resolve(saveLocallyFallback(buffer, folder, mimeType));
  }

  // 3. Legacy Cloudinary support
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
      },
      (error, result) => {
        if (error) return reject(new AppError(`Image upload failed: ${error.message}`, 502));
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          format: result.format,
          resourceType: result.resource_type,
        });
      }
    );
    stream.end(buffer);
  });
};

const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  if (!publicId) return null;
  if (String(publicId).startsWith('imagekit:')) {
    return deleteFromImageKit(String(publicId).replace('imagekit:', ''));
  }
  if (String(publicId).startsWith('local:')) {
    try {
      const rel = String(publicId).replace('local:', '');
      const fullPath = path.join(UPLOADS_ROOT, rel);
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    } catch {
      // ignore cleanup errors
    }
    return null;
  }
  if (!isCloudinaryConfigured()) return null;
  try {
    return await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (err) {
    console.warn('Cloudinary destroy failed:', err.message);
    return null;
  }
};

module.exports = {
  cloudinary,
  UPLOADS_ROOT,
  isImageKitConfigured,
  isCloudinaryConfigured,
  getUploadProvider,
  uploadBufferToImageKit,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
};
