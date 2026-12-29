/** The size of the square it is shown in, for a sharp screen. */
const SIDE = 320;

/**
 * A small picture of an image file of this device. Drawn here: the security policy allows no `blob:` address, and ten
 * photos of a phone at their full size would fill its memory. `null` when the browser cannot read it.
 */
export async function smallPicture(file: File): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, SIDE / Math.min(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL('image/jpeg', 0.8);
  } catch {
    return null;
  }
}
