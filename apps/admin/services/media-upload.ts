import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { computeConstrainedDimensions } from './cms-helpers';
import {
  UPLOAD_MAX_DIMENSION_PX,
  type AdminApiClient,
  type ImageRef,
  type MediaAsset,
  type MediaUploadMeta,
} from './contracts';

export interface PreparedLocalImage {
  uri: string;
  filename: string;
  mimeType: string;
  width: number;
  height: number;
}

export async function pickDeviceImage(
  source: 'library' | 'camera',
): Promise<ImagePicker.ImagePickerAsset | null> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Camera permission is required to capture studio images.');
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 1,
      exif: true,
    });
    if (result.canceled || !result.assets[0]) {
      return null;
    }
    return result.assets[0];
  }

  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Photo library permission is required to select artwork.');
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 1,
    exif: true,
    allowsMultipleSelection: false,
  });
  if (result.canceled || !result.assets[0]) {
    return null;
  }
  return result.assets[0];
}

/**
 * Resizes images exceeding `UPLOAD_MAX_DIMENSION_PX` (3200px) and compresses high-megapixel
 * camera captures before sending over mobile networks to Cloud Functions -> ImgBB.
 */
export async function prepareImageForUpload(
  asset: ImagePicker.ImagePickerAsset,
): Promise<PreparedLocalImage> {
  const rawMime = asset.mimeType?.toLowerCase() ?? 'image/jpeg';
  // Keep GIFs untouched so animation frames are preserved.
  if (rawMime === 'image/gif') {
    return {
      uri: asset.uri,
      filename: asset.fileName ?? `studio-${Date.now()}.gif`,
      mimeType: 'image/gif',
      width: asset.width,
      height: asset.height,
    };
  }

  const constrained = computeConstrainedDimensions(
    asset.width,
    asset.height,
    UPLOAD_MAX_DIMENSION_PX,
  );
  const preservePng = rawMime === 'image/png';
  const format = preservePng ? SaveFormat.PNG : SaveFormat.JPEG;
  const outputMime = preservePng ? 'image/png' : 'image/jpeg';
  const ext = preservePng ? 'png' : 'jpg';

  const context = ImageManipulator.manipulate(asset.uri);
  try {
    if (constrained.resized) {
      context.resize({ width: constrained.width, height: constrained.height });
    }
    const rendered = await context.renderAsync();
    try {
      const saved = await rendered.saveAsync({
        compress: preservePng ? 1 : 0.86,
        format,
      });
      const baseName = (asset.fileName ?? `studio-${Date.now()}`).replace(/\.[^.]+$/, '');
      return {
        uri: saved.uri,
        filename: `${baseName}.${ext}`,
        mimeType: outputMime,
        width: saved.width,
        height: saved.height,
      };
    } finally {
      rendered.release();
    }
  } finally {
    context.release();
  }
}

export async function uploadPreparedMedia(
  api: AdminApiClient,
  prepared: PreparedLocalImage,
  meta: MediaUploadMeta,
): Promise<MediaAsset> {
  const formData = new FormData();
  // React Native's native FormData accepts `{ uri, name, type }` file descriptors.
  formData.append('file', {
    uri: prepared.uri,
    name: prepared.filename,
    type: prepared.mimeType,
  } as unknown as Blob);
  formData.append('meta', JSON.stringify(meta));
  return api.media.upload(formData);
}

export function mediaAssetToImageRef(asset: MediaAsset): ImageRef {
  return {
    mediaId: asset.id,
    url: asset.url,
    thumbUrl: asset.thumbUrl,
    width: asset.width,
    height: asset.height,
    alt: asset.alt,
    blurDataUrl: null,
  };
}
