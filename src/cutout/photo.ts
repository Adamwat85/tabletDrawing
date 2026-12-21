/** Turns a picture into raw pixels. Re-drawing it drops all metadata, including where it was taken. */
const MAX_SIDE = 1300;
const MAX_BYTES = 40 * 1024 * 1024;
const TYPES = /^image\/(jpeg|png|webp|heic|heif)$/;

export class PhotoError extends Error {}

function toPixels(src: CanvasImageSource, w: number, h: number, sx = 0, sy = 0, sw = w, sh = h): ImageData {
  const f = Math.min(1, MAX_SIDE / Math.max(sw, sh));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(sw * f));
  c.height = Math.max(1, Math.round(sh * f));
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return g.getImageData(0, 0, c.width, c.height);
}

export async function photoFromFile(file: File): Promise<ImageData> {
  if (!TYPES.test(file.type)) throw new PhotoError('type');
  if (file.size > MAX_BYTES) throw new PhotoError('size');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) throw new Error('empty');
    return toPixels(img, img.naturalWidth, img.naturalHeight);
  } catch {
    throw new PhotoError('decode');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Grabs the part of the video that is visible inside a box shown with object-fit: cover. */
export function photoFromVideo(v: HTMLVideoElement): ImageData {
  const vw = v.videoWidth, vh = v.videoHeight;
  const f = Math.max(v.clientWidth / vw, v.clientHeight / vh);
  const sw = v.clientWidth / f, sh = v.clientHeight / f;
  return toPixels(v, vw, vh, (vw - sw) / 2, (vh - sh) / 2, sw, sh);
}

let current: ImageData | null = null;
export const setPhoto = (p: ImageData | null): void => { current = p; };
export const takePhoto = (): ImageData | null => current;
