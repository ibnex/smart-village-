import { cloudinary } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export async function uploadComplaintPhoto({ buffer, mimeType, visibility, villageId }) {
  if (!env.hasCloudinaryConfig) {
    throw new AppError(
      503,
      'MEDIA_STORAGE_NOT_CONFIGURED',
      'Image upload storage (Cloudinary) is not configured on this server yet.'
    );
  }

  const isPrivate = visibility === 'private';
  const folder = isPrivate
    ? `smart-village/complaints/private/${villageId}`
    : `smart-village/complaints/public/${villageId}`;

  const dataUri = `data:${mimeType};base64,${buffer.toString('base64')}`;

  const uploaded = await cloudinary.uploader.upload(dataUri, {
    folder,
    resource_type: 'image',
    type: isPrivate ? 'authenticated' : 'upload',
    overwrite: false,
    unique_filename: true
  });

  return {
    publicId: uploaded.public_id,
    accessMode: isPrivate ? 'authenticated' : 'public',
    // Never persist a permanently open URL for private complaints
    secureUrl: isPrivate ? null : uploaded.secure_url,
    mimeType,
    bytes: uploaded.bytes
  };
}

export function generateAuthorizedPhotoUrl(photo, ttlSeconds = 600) {
  if (!photo || !photo.publicId) return null;

  if (photo.accessMode === 'public') {
    return photo.secureUrl || cloudinary.url(photo.publicId, { secure: true, resource_type: 'image' });
  }

  if (!env.hasCloudinaryConfig) {
    return null;
  }

  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
  return cloudinary.url(photo.publicId, {
    resource_type: 'image',
    type: 'authenticated',
    sign_url: true,
    secure: true,
    expires_at: expiresAt
  });
}
