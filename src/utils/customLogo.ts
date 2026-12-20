export const MAX_CUSTOM_LOGO_DATA_URL_LENGTH = 55_000;
export const MAX_BADGE_TEXT_LENGTH = 6;

export type BuiltinIconKey =
  // Kategori & Aktivitas Harian
  | 'utensils'
  | 'coffee'
  | 'pizza'
  | 'cup-soda'
  | 'ice-cream'
  | 'cookie'
  | 'sandwich'
  | 'soup'
  | 'chef-hat'
  | 'wine'
  | 'apple'
  | 'car'
  | 'bike'
  | 'bus'
  | 'train'
  | 'fuel'
  | 'truck'
  | 'plane'
  | 'compass'
  | 'map-pin'
  | 'shopping-bag'
  | 'shopping-cart'
  | 'shopping-basket'
  | 'shirt'
  | 'watch'
  | 'glasses'
  | 'backpack'
  | 'package'
  | 'zap'
  | 'wifi'
  | 'phone'
  | 'plug'
  | 'droplets'
  | 'flame'
  | 'lightbulb'
  | 'tv'
  | 'monitor'
  | 'printer'
  | 'headphones'
  | 'mic'
  | 'film'
  | 'clapperboard'
  | 'gamepad-2'
  | 'music'
  | 'camera'
  | 'ticket'
  | 'trophy'
  | 'heart-pulse'
  | 'stethoscope'
  | 'pill'
  | 'syringe'
  | 'thermometer'
  | 'graduation-cap'
  | 'book-open'
  | 'book'
  | 'home'
  | 'building-2'
  | 'sofa'
  | 'armchair'
  | 'bed'
  | 'bath'
  | 'lamp'
  | 'key'
  | 'umbrella'
  | 'shield-check'
  | 'dumbbell'
  | 'scissors'
  | 'wrench'
  | 'hammer'
  | 'paintbrush'
  | 'palette'
  | 'baby'
  | 'paw-print'
  | 'flower-2'
  | 'leaf'
  | 'tree-pine'
  | 'sun'
  | 'moon'
  | 'cloud'
  | 'heart'
  | 'users'
  | 'star'
  | 'crown'
  | 'shield'
  | 'gem'
  | 'globe'
  | 'sparkles'
  | 'rocket'
  | 'target'
  | 'credit-card'
  | 'receipt'
  | 'calculator'
  | 'scale'
  | 'hand-heart'
  | 'briefcase'
  | 'store'
  | 'laptop'
  | 'trending-up'
  | 'badge-dollar-sign'
  | 'award'
  | 'gift'
  | 'coins'
  | 'banknote'
  | 'percent'
  | 'calendar'
  | 'bell'
  | 'mail'
  | 'megaphone'
  | 'send'
  | 'rotate-ccw'
  | 'wallet'
  | 'landmark'
  | 'smartphone'
  | 'piggy-bank'
  | 'tag'
  | 'more-horizontal'
  | 'arrow-left-right'
  // Logo Bank & E-Wallet Indonesia / Global
  | 'logo-bca'
  | 'logo-mandiri'
  | 'logo-bri'
  | 'logo-bni'
  | 'logo-bsi'
  | 'logo-cimb'
  | 'logo-permata'
  | 'logo-danamon'
  | 'logo-btn'
  | 'logo-ocbc'
  | 'logo-seabank'
  | 'logo-jago'
  | 'logo-jenius'
  | 'logo-neobank'
  | 'logo-superbank'
  | 'logo-krom'
  | 'logo-linebank'
  | 'logo-allo'
  | 'logo-gopay'
  | 'logo-ovo'
  | 'logo-dana'
  | 'logo-shopeepay'
  | 'logo-linkaja'
  | 'logo-isaku'
  | 'logo-astrapay'
  | 'logo-sakuku'
  | 'logo-qris'
  | 'logo-rupiah'
  | 'logo-paypal'
  | 'logo-visa'
  | 'logo-mastercard'
  // Logo Layanan, Toko, Operator & Investasi Populer
  | 'logo-tokopedia'
  | 'logo-shopee'
  | 'logo-lazada'
  | 'logo-blibli'
  | 'logo-tiktok'
  | 'logo-bukalapak'
  | 'logo-gojek'
  | 'logo-grab'
  | 'logo-pln'
  | 'logo-pdam'
  | 'logo-bpjs'
  | 'logo-telkomsel'
  | 'logo-xl'
  | 'logo-indosat'
  | 'logo-tri'
  | 'logo-smartfren'
  | 'logo-indihome'
  | 'logo-biznet'
  | 'logo-netflix'
  | 'logo-spotify'
  | 'logo-youtube'
  | 'logo-apple'
  | 'logo-google'
  | 'logo-indomaret'
  | 'logo-alfamart'
  | 'logo-superindo'
  | 'logo-pertamina'
  | 'logo-shell'
  | 'logo-kai'
  | 'logo-traveloka'
  | 'logo-tiketcom'
  | 'logo-starbucks'
  | 'logo-mcd'
  | 'logo-kfc'
  | 'logo-jne'
  | 'logo-jnt'
  | 'logo-bibit'
  | 'logo-ajaib'
  | 'logo-pegadaian';

/**
 * Built-in icon/logo key, custom monogram badge (`badge:TEXT`),
 * or compressed base64 raster logo (`data:image/png|jpeg|webp;base64,...`).
 */
export type IconKey = BuiltinIconKey | `badge:${string}` | `data:image/${string}`;

export function isCustomLogoDataUrl(val: unknown): val is `data:image/${string}` {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (trimmed.length < 30 || trimmed.length > MAX_CUSTOM_LOGO_DATA_URL_LENGTH) return false;
  return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed);
}

export function isBadgeIconKey(val: unknown): val is `badge:${string}` {
  if (typeof val !== 'string') return false;
  if (!val.startsWith('badge:')) return false;
  const text = val.slice(6).trim();
  return text.length >= 1 && text.length <= 16 && val.length <= 40;
}

export function getBadgeIconText(val: string): string {
  return val.slice(6).trim().slice(0, MAX_BADGE_TEXT_LENGTH);
}

export function formatBadgeIconKey(raw: string): `badge:${string}` | null {
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_BADGE_TEXT_LENGTH);
  if (!cleaned) return null;
  return `badge:${cleaned}`;
}

export async function compressCustomLogoFile(file: File): Promise<`data:image/${string}`> {
  if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type.toLowerCase())) {
    throw new Error('Pilih gambar logo berformat PNG, JPG, atau WEBP.');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Ukuran file logo maksimal 8 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('File gambar tidak dapat dibuka.'));
      el.src = objectUrl;
    });

    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) {
      throw new Error('Dimensi gambar tidak valid.');
    }

    const sizes = [96, 72, 56];
    for (const size of sizes) {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Browser tidak mendukung pemrosesan gambar.');
      }

      ctx.clearRect(0, 0, size, size);
      const scale = Math.min(size / w, size / h);
      const drawW = Math.max(1, Math.round(w * scale));
      const drawH = Math.max(1, Math.round(h * scale));
      const offsetX = Math.round((size - drawW) / 2);
      const offsetY = Math.round((size - drawH) / 2);
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

      // Prefer WebP (keeps transparency & tiny size), fall back to PNG / JPEG
      const webpUrl = canvas.toDataURL('image/webp', 0.85);
      if (isCustomLogoDataUrl(webpUrl)) {
        return webpUrl;
      }
      const pngUrl = canvas.toDataURL('image/png');
      if (isCustomLogoDataUrl(pngUrl)) {
        return pngUrl;
      }

      const jpgCanvas = document.createElement('canvas');
      jpgCanvas.width = size;
      jpgCanvas.height = size;
      const jCtx = jpgCanvas.getContext('2d');
      if (jCtx) {
        jCtx.fillStyle = '#FFFFFF';
        jCtx.fillRect(0, 0, size, size);
        jCtx.drawImage(img, offsetX, offsetY, drawW, drawH);
        const jpegUrl = jpgCanvas.toDataURL('image/jpeg', 0.82);
        if (isCustomLogoDataUrl(jpegUrl)) {
          return jpegUrl;
        }
      }
    }

    throw new Error('Gambar logo terlalu detail. Coba gambar yang lebih sederhana.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
