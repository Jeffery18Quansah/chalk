/** The most photos one order can have. The database allows no more (migration 0004). */
export const MAX_PHOTOS = 4;

/**
 * Shrinks a photo so its longest side is at most `maxSide` px, as a JPEG.
 * Phone photos are several MB; this keeps uploads quick on a weak signal.
 * Adapted from Circle's src/lib/photo.ts, returning a Blob for upload instead of a data URL.
 */
export function shrinkPhoto(file: File, maxSide = 1280, quality = 0.75): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);

      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Couldn't read that photo."));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Couldn't read that photo."))),
        "image/jpeg",
        quality,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Couldn't read that photo. Try a different one."));
    };

    img.src = url;
  });
}
