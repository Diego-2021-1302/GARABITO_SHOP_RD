import React from 'react';
import { getAssetUrl } from '../../utils/asset';

interface ShipmentProductItem {
  id?: number | string;
  product?: ({ name?: string } & Record<string, unknown>) | null;
}

interface ShipmentProductsPreviewProps {
  items?: ShipmentProductItem[];
  className?: string;
}

const ShipmentProductsPreview: React.FC<ShipmentProductsPreviewProps> = ({ items = [], className = '' }) => {
  const products = items.filter((item) => item.product);
  if (products.length === 0) return null;

  return (
    <div className={`flex min-w-0 items-center gap-3 ${className}`}>
      <div className="flex shrink-0 -space-x-2">
        {products.slice(0, 3).map((item, index) => (
          <img
            key={item.id ?? index}
            src={getAssetUrl(item.product)}
            alt={item.product?.name || 'Producto'}
            loading="lazy"
            onError={(event) => {
              event.currentTarget.src = '/placeholder.svg';
            }}
            className="h-10 w-10 rounded-xl border-2 border-white bg-slate-100 object-cover dark:border-dark-surface"
          />
        ))}
        {products.length > 3 && (
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-white bg-slate-100 text-[10px] font-black text-slate-500 dark:border-dark-surface dark:bg-white/10 dark:text-gray-300">
            +{products.length - 3}
          </span>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-gray-400">
          {products.length} {products.length === 1 ? 'producto' : 'productos'}
        </p>
        <p className="truncate text-xs font-bold text-slate-700 dark:text-white">
          {products.map((item) => item.product?.name).filter(Boolean).join(', ')}
        </p>
      </div>
    </div>
  );
};

export default ShipmentProductsPreview;
