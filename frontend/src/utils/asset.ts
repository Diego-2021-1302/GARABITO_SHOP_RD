/**
 * Resuelve la URL de un asset (imagen, logo, etc.) asegurando que apunte al dominio correcto.
 * Si el asset está en 'storage', lo redirige al backend. Si es local, lo mantiene en el frontend.
 */
export const getAssetUrl = (path: any): string => {
  if (!path) return '/placeholder.png';

  // Si el path es un objeto (relaciones de Eloquent), extraemos la URL
  const finalPath = typeof path === 'object' ? (path.image_url || path.logo_url || path.url) : path;

  if (!finalPath || typeof finalPath !== 'string') return '/placeholder.png';

  if (finalPath.startsWith('blob:') || finalPath.startsWith('data:')) {
    return finalPath;
  }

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

  cleanPath = cleanPath.replace(/\/+/g, '/');

  // Identificar si el asset pertenece al almacenamiento del backend
  const isBackendAsset = cleanPath.includes('/storage/') ||
                         cleanPath.includes('brands/') ||
                         cleanPath.includes('products/') ||
                         cleanPath.includes('bank_logos/') ||
                         cleanPath.includes('payment_proofs/') ||
                         cleanPath.includes('invoices/') ||
                         cleanPath.includes('categories/');

  if (isBackendAsset) {
    let storagePath = cleanPath;

    if (cleanPath.includes('/storage/')) {
       storagePath = cleanPath.substring(cleanPath.indexOf('/storage/'));
    } else {
       const relativePath = cleanPath.startsWith('/') ? cleanPath.substring(1) : cleanPath;
       storagePath = `/storage/${relativePath}`;
    }

    const developmentApiBase = import.meta.env.DEV
      ? import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, '') || ''
      : '';
    return `${developmentApiBase}${storagePath}`;
  }

  // Assets locales del frontend (en la carpeta public)
  return cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;
};
