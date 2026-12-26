/**
 * Compresses an uploaded image client-side using Canvas so Demo Mode localStorage
 * stays lightweight (~60-140KB per photo) and Supabase uploads stay fast on mobile data.
 */
async function renderResizedCanvas(file: File, maxDimension: number): Promise<HTMLCanvasElement> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = objectUrl;
    });

    let { width, height } = img;
    if (width > maxDimension || height > maxDimension) {
      if (width >= height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.drawImage(img, 0, 0, width, height);
    return canvas;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function compressImageToDataUrl(
  file: File,
  maxDimension = 960,
  quality = 0.8,
): Promise<string> {
  const canvas = await renderResizedCanvas(file, maxDimension);
  const webp = canvas.toDataURL('image/webp', quality);
  if (webp.startsWith('data:image/webp')) {
    return webp;
  }
  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressImageToBlob(
  file: File,
  maxDimension = 1280,
  quality = 0.84,
): Promise<{ blob: Blob; ext: string; mime: string }> {
  const canvas = await renderResizedCanvas(file, maxDimension);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/webp', quality),
  );

  if (blob && blob.type === 'image/webp') {
    return { blob, ext: 'webp', mime: 'image/webp' };
  }

  const jpegBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality),
  );
  if (!jpegBlob) {
    throw new Error('Failed to encode compressed image.');
  }
  return { blob: jpegBlob, ext: 'jpg', mime: 'image/jpeg' };
}
