const PLACEHOLDER_URL = '/placeholder.svg';
const BACKEND_ASSET_DIRECTORIES = [
  'brands/',
  'products/',
  'bank_logos/',
  'payment_proofs/',
  'invoices/',
  'categories/',
];

const getAssetPath = (value: unknown): string | undefined => {
  if (typeof value === 'string') return value.trim() || undefined;
  if (Array.isArray(value)) {
    for (const item of value) {
      const path = getAssetPath(item);
      if (path) return path;
    }
    return undefined;
  }
  if (!value || typeof value !== 'object') return undefined;

  const asset = value as Record<string, unknown>;
  for (const key of [
    'images',
    'primary_image',
    'primaryImage',
    'image_url',
    'imageUrl',
    'logo_url',
    'logoUrl',
    'bankLogo',
    'profile_photo',
    'profilePhoto',
    'avatar',
    'secure_url',
    'secureUrl',
    'url',
    'path',
    'src',
  ]) {
    const path = getAssetPath(asset[key]);
    if (path) return path;
  }

  return undefined;
};

/**
 * Resolves asset fields from both API resources and raw Eloquent relations.
 */
export const getAssetUrl = (value: unknown): string => {
  const finalPath = getAssetPath(value);
  if (!finalPath) return PLACEHOLDER_URL;

  if (finalPath.startsWith('blob:') || finalPath.startsWith('data:')) {
    return finalPath;
  }

  if (finalPath.includes('via.placeholder.com')) return PLACEHOLDER_URL;

  if (finalPath.includes('cloudinary.com')) {
    return finalPath.replace('/upload/', '/upload/f_auto,q_auto,w_auto/');
  }

  let cleanPath = finalPath;
  if (/^https?:\/\//i.test(finalPath)) {
    let absoluteUrl: URL;
    try {
      absoluteUrl = new URL(finalPath);
    } catch {
      return finalPath;
    }
    const backendAsset = absoluteUrl.pathname.includes('/storage/')
      || absoluteUrl.hostname.endsWith('.trycloudflare.com')
      || absoluteUrl.hostname === 'garabito-shop-rd.onrender.com';
    if (!backendAsset) return finalPath;
    cleanPath = absoluteUrl.pathname;
  }

  cleanPath = cleanPath.replace(/\\/g, '/').replace(/\/+/g, '/');

  const normalizedPath = cleanPath.replace(/^\/+/, '');
  const isBackendAsset = /(^|\/)storage\//.test(cleanPath) ||
    BACKEND_ASSET_DIRECTORIES.some((directory) =>
      normalizedPath.startsWith(directory) || normalizedPath.includes(`/${directory}`),
    );

  if (isBackendAsset) {
    const storageIndex = cleanPath.indexOf('/storage/');
    const storagePath = storageIndex >= 0
      ? cleanPath.substring(storageIndex)
      : normalizedPath.startsWith('storage/')
        ? `/${normalizedPath}`
        : `/storage/${normalizedPath}`;

    const developmentApiBase = import.meta.env.DEV
      ? import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, '') || ''
      : '';
    return `${developmentApiBase}${storagePath}`;
  }

  // Assets locales del frontend (en la carpeta public)
  return cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;
};
