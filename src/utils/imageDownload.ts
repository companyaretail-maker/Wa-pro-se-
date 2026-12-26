export type ImageDownloadFormat = 'jpg' | 'jpeg' | 'png';

/**
 * Downloads a local image asset converted via canvas to a genuine JPG, JPEG, or PNG file.
 */
export async function downloadImageAsFormat(
  srcUrl: string,
  baseFilename: string,
  format: ImageDownloadFormat
): Promise<void> {
  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
  const quality = format === 'png' ? undefined : 0.95;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Could not load image: ${srcUrl}`));
    el.src = srcUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas context unavailable for image export.');
  }

  // Paint matching dark backdrop for JPEG exports to avoid transparent black artifacts
  if (format !== 'png') {
    ctx.fillStyle = '#0A0F0D';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode image file.'))),
      mimeType,
      quality
    );
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${baseFilename}.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
