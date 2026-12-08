const MAX_IMAGE_DIMENSION = 1920;
const MIN_IMAGE_SIZE_TO_OPTIMIZE = 512 * 1024;
const IMAGE_QUALITY = 0.82;

export const optimizePaymentProof = async (file: File): Promise<File> => {
  if (!file.type.startsWith('image/') || file.size < MIN_IMAGE_SIZE_TO_OPTIMIZE) {
    return file;
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  try {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se pudo preparar la imagen del comprobante.');

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => result
          ? resolve(result)
          : reject(new Error('No se pudo comprimir la imagen del comprobante.')),
        'image/webp',
        IMAGE_QUALITY,
      );
    });

    if (blob.size >= file.size) return file;

    const extension = blob.type === 'image/webp'
      ? 'webp'
      : blob.type === 'image/jpeg'
        ? 'jpg'
        : 'png';
    const basename = file.name.replace(/\.[^.]+$/, '');

    return new File([blob], `${basename}.${extension}`, {
      type: blob.type,
      lastModified: file.lastModified,
    });
  } finally {
    bitmap.close();
    canvas.width = 0;
    canvas.height = 0;
  }
};
