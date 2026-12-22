import { ProductImageApi } from '../api/api';

const MIME: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };

/** A photo picked/captured on this device (not one already stored on the server). */
export const isLocalImage = (uri: string) => !/^https?:/i.test(uri);

/**
 * Upload device photos to a product. Best effort: returns how many failed so the caller can warn
 * without undoing the save. The first photo becomes the primary one when `makeFirstPrimary` is true.
 */
export async function uploadProductImages(productId: number, uris: string[], makeFirstPrimary: boolean): Promise<number> {
  let failed = 0;
  const local = uris.filter(isLocalImage);
  for (let i = 0; i < local.length; i++) {
    try {
      const uri = local[i];
      const ext = uri.split('.').pop()?.toLowerCase() ?? 'jpg';
      await ProductImageApi.upload(
        productId,
        { uri, name: `product_${productId}_${Date.now()}_${i}.${ext}`, type: MIME[ext] || 'image/jpeg' },
        { is_primary: makeFirstPrimary && i === 0 },
      );
    } catch (e: any) {
      failed++;
      console.warn('[productImages] upload failed:', e?.response?.status, JSON.stringify(e?.response?.data ?? e?.message));
    }
  }
  return failed;
}