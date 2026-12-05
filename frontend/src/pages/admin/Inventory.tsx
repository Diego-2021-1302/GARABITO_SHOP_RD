import React, { useState, useMemo } from 'react';
import { 
  History, 
  Search, 
  Boxes,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Plus,
  ShoppingCart,
  ArrowRight,
  AlertTriangle,
  Hash,
  Printer,
  CheckCircle2,
  Building2,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useInventoryMovements } from '../../hooks/useInventory';
import { useProducts } from '../../hooks/useProducts';
import SEO from '../../components/common/SEO';
import { getAssetUrl } from '../../utils/asset';

const AdminInventory: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'stock' | 'movements' | 'reorder'>('stock');
  const [stockSearchTerm, setStockSearchTerm] = useState('');
  const [moveSearchTerm, setMoveSearchTerm] = useState('');
  const [movementPage, setMovementPage] = useState(1);
  
  // Estados para filtros de movimientos
  const [moveDateFrom, setMoveDateFrom] = useState('');
  const [moveDateTo, setMoveDateTo] = useState('');

  const { data: productsDataRaw, isLoading: isLoadingProducts } = useProducts({ 
    search: activeTab === 'stock' ? stockSearchTerm : '',
    admin: true
  });

  const products = useMemo(() => {
    if (!productsDataRaw) return [];
    return Array.isArray(productsDataRaw) ? productsDataRaw : productsDataRaw.data || [];
  }, [productsDataRaw]);
  
  // Parámetros para el historial de movimientos
  const movementsParams = useMemo(() => ({
    search: moveSearchTerm,
    date_from: moveDateFrom || undefined,
    date_to: moveDateTo || undefined,
    page: movementPage,
  }), [moveSearchTerm, moveDateFrom, moveDateTo, movementPage]);

  const {
    data: movementsData,
    isLoading: isLoadingMovements,
    isError: isMovementsError,
    refetch: refetchMovements,
  } = useInventoryMovements(movementsParams);
  const movements = movementsData?.data || [];
  
  // Lógica de Demanda / Sugerencia de Pedido Basada en Mínimos y Máximos Reales
  const lowStockProducts = useMemo(() => {
    return products.filter((p: any) => {
      const stock = Number(p.stock_quantity || p.stock || 0);
      const minStock = Number(p.minimum_stock ?? p.minimumStock ?? 0);
      return minStock > 0 && stock <= minStock;
    }).map((p: any) => {
      const stock = Number(p.stock_quantity || p.stock || 0);
      const minStockValue = Number(p.minimum_stock ?? p.minimumStock ?? 0);
      const maxStockValue = Number(p.maximum_stock ?? p.maximumStock ?? 0);
      const suggested = maxStockValue > stock ? maxStockValue - stock : 0;
      
      return {
        ...p,
        minimum_stock: minStockValue, // Asegurar compatibilidad para la UI
        maximum_stock: maxStockValue, // Asegurar compatibilidad para la UI
        suggestedOrder: suggested,
        providerName: p.mainProviderName || 'Proveedor no asignado'
      };
    });
  }, [products]);

  // Agrupar productos por proveedor para el reporte
  const productsByProvider = useMemo(() => {
    const groups: Record<string, any[]> = {};
    lowStockProducts.forEach(p => {
      const provider = p.providerName;
      if (!groups[provider]) groups[provider] = [];
      groups[provider].push(p);
    });
    return groups;
  }, [lowStockProducts]);

  const handlePrintList = () => {
    window.print();
  };

  const clearMoveFilters = () => {
    setMoveDateFrom('');
    setMoveDateTo('');
    setMoveSearchTerm('');
    setMovementPage(1);
  };

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 pb-24 sm:space-y-6 sm:pb-20">
      <SEO title="Gestión de Inventario | Admin" />
      
      <div className="flex flex-col gap-4 print:hidden sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-black uppercase tracking-tighter text-slate-800 dark:text-white sm:text-3xl">
            Inventario Central
          </h1>
          <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
            Existencias, Historial y Reposición Inteligente
          </p>
        </div>
        <div className="flex w-full sm:w-auto">
          <button 
            onClick={() => navigate('/admin/compras/nueva')}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand-primary px-4 py-3 text-xs font-black uppercase text-white shadow-xl shadow-brand-primary/20 transition-all hover:scale-[1.01] active:scale-95 sm:w-auto sm:gap-3 sm:px-7"
          >
            <Plus className="h-5 w-5 shrink-0" />
            Entrada por Factura
          </button>
        </div>
      </div>

      {/* TABS NAVEGACIÓN */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm print:hidden dark:border-white/5 dark:bg-[#0B0F1A] sm:flex sm:gap-2 sm:rounded-[24px] sm:p-2">
          {[
            { id: 'stock', label: 'Existencias Actuales', mobileLabel: 'Stock', icon: Boxes },
            { id: 'movements', label: 'Historial de Movimientos', mobileLabel: 'Movimientos', icon: History },
            { id: 'reorder', label: 'Sugerencias de Pedido', mobileLabel: 'Reposición', icon: ShoppingCart, badge: lowStockProducts.length }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as 'stock' | 'movements' | 'reorder')}
                    aria-pressed={activeTab === tab.id}
                    aria-label={tab.label}
                    className={`flex min-h-[60px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-center text-[8px] font-black uppercase tracking-wide transition-all sm:min-h-11 sm:flex-1 sm:flex-row sm:gap-3 sm:whitespace-nowrap sm:rounded-2xl sm:px-3 sm:py-3 sm:text-[10px] sm:tracking-widest ${
                      activeTab === tab.id
                        ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20'
                        : 'text-slate-400 hover:text-slate-600 dark:hover:text-white'
                    }`}
                >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="sm:hidden">{tab.mobileLabel}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                    {tab.badge ? (
                      <span className={`rounded-full px-2 py-0.5 text-[9px] ${activeTab === tab.id ? 'bg-white text-brand-primary' : 'bg-red-500 text-white'}`}>
                        {tab.badge}
                      </span>
                    ) : null}
                </button>
              );
            })}
      </div>

      {/* BARRA DE FILTROS DINÁMICA */}
      {activeTab !== 'reorder' && (
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm print:hidden dark:border-white/5 dark:bg-[#0B0F1A] sm:rounded-[24px] sm:p-5">
        {activeTab === 'movements' ? (
          <div className="space-y-3 sm:space-y-4">
            <div className="mb-1 flex items-center gap-2">
              <Filter className="w-4 h-4 text-brand-primary" />
              <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Filtros de Historial</h3>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 sm:gap-4">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Buscar por SKU o Nombre..."
                  aria-label="Buscar movimientos por producto o referencia"
                  className="min-h-11 w-full rounded-xl border-0 bg-slate-50 py-3 pl-12 pr-4 text-xs font-bold outline-none transition-all focus:ring-2 focus:ring-brand-primary/10 dark:bg-white/5 dark:text-white"
                  value={moveSearchTerm}
                  onChange={(e) => {
                    setMoveSearchTerm(e.target.value);
                    setMovementPage(1);
                  }}
                />
              </div>
              <label className="flex min-h-11 items-center gap-2 rounded-xl bg-slate-50 px-3 dark:bg-white/5">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-[10px] font-black text-slate-400 uppercase">Desde</span>
                <input 
                  type="date" 
                  aria-label="Desde fecha"
                  className="min-h-11 w-full min-w-0 flex-1 border-0 bg-transparent px-1 text-xs font-bold outline-none focus:ring-2 focus:ring-brand-primary/10 dark:text-white"
                  value={moveDateFrom}
                  onChange={(e) => {
                    setMoveDateFrom(e.target.value);
                    setMovementPage(1);
                  }}
                />
              </label>
              <label className="flex min-h-11 items-center gap-2 rounded-xl bg-slate-50 px-3 dark:bg-white/5">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-[10px] font-black text-slate-400 uppercase">Hasta</span>
                <input 
                  type="date" 
                  aria-label="Hasta fecha"
                  className="min-h-11 w-full min-w-0 flex-1 border-0 bg-transparent px-1 text-xs font-bold outline-none focus:ring-2 focus:ring-brand-primary/10 dark:text-white"
                  value={moveDateTo}
                  onChange={(e) => {
                    setMoveDateTo(e.target.value);
                    setMovementPage(1);
                  }}
                />
              </label>
              <button 
                type="button"
                onClick={clearMoveFilters}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-100 py-3 text-xs font-bold text-slate-500 transition-all hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" /> Limpiar Filtros
              </button>
            </div>
          </div>
        ) : (
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Filtrar productos..."
              aria-label="Buscar productos en inventario"
              className="min-h-11 w-full rounded-xl border-0 bg-slate-50 py-3 pl-12 pr-4 text-xs font-bold outline-none transition-all focus:ring-2 focus:ring-brand-primary/10 dark:bg-white/5 dark:text-white"
              value={stockSearchTerm}
              onChange={(e) => setStockSearchTerm(e.target.value)}
            />
          </div>
        )}
      </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/5 dark:bg-[#0B0F1A] sm:rounded-[32px]">
        <div className="overflow-x-auto">
          
          {/* VISTA STOCK */}
          {activeTab === 'stock' && (
            <>
            <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4 xl:hidden">
              {isLoadingProducts ? (
                <div className="col-span-full flex justify-center py-10">
                  <span className="sr-only">Cargando inventario</span>
                  <div className="h-7 w-7 animate-spin rounded-full border-2 border-brand-primary/20 border-t-brand-primary" />
                </div>
              ) : products.length === 0 ? (
                <p className="col-span-full px-3 py-10 text-center text-sm text-slate-400">
                  No se encontraron productos.
                </p>
              ) : products.map((product: any) => {
                const stock = Number(product.stock_quantity || product.stock || 0);
                const minStock = Number(product.minimum_stock ?? product.minimumStock ?? 0);
                const isLowStock = minStock > 0 && stock <= minStock;
                const status = stock <= 0 ? 'Agotado' : isLowStock ? 'Stock bajo' : 'Suficiente';

                return (
                  <article
                    key={product.id}
                    className="min-w-0 rounded-2xl border border-slate-200 p-4 dark:border-white/10"
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-100 dark:border-white/10 dark:bg-white/5">
                        <img src={getAssetUrl(product.images?.[0])} alt="" className="h-full w-full object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h2 className="break-words text-sm font-bold text-slate-800 dark:text-white">{product.name}</h2>
                        <p className="mt-1 text-[10px] font-medium text-slate-400">
                          {product.category?.name || 'General'}
                        </p>
                        <p className="mt-1 break-all font-mono text-[10px] text-slate-500">{product.sku}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase ${
                        stock <= 0
                          ? 'bg-red-500/10 text-red-600'
                          : isLowStock
                            ? 'bg-amber-500/10 text-amber-600'
                            : 'bg-emerald-500/10 text-emerald-600'
                      }`}>
                        {status}
                      </span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 dark:border-white/5">
                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-400">Disponible</p>
                        <p className={`mt-0.5 text-xl font-black ${isLowStock ? 'text-red-500' : 'text-slate-800 dark:text-white'}`}>
                          {stock}
                          {minStock > 0 && <span className="ml-1 text-[10px] font-medium text-slate-400">/ mín. {minStock}</span>}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-semibold uppercase text-slate-400">Costo / venta</p>
                        <p className="mt-1 text-xs font-bold text-slate-700 dark:text-slate-200">
                          C: RD$ {Number(product.cost || 0).toLocaleString()}
                        </p>
                        <p className="text-xs font-bold text-brand-primary">
                          V: RD$ {Number(product.price || 0).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            <table className="hidden w-full min-w-[900px] text-left xl:table">
                <thead>
                    <tr className="text-slate-400 dark:text-gray-500 text-[10px] uppercase tracking-[2px] font-black bg-slate-50/50 dark:bg-white/[0.02] border-b border-slate-100 dark:border-white/5">
                        <th className="px-8 py-6">Producto / Catálogo</th>
                        <th className="px-8 py-6">SKU</th>
                        <th className="px-8 py-6 text-center">Disponible</th>
                        <th className="px-8 py-6 text-right">Costo / Precio</th>
                        <th className="px-8 py-6 text-center">Estado</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                    {!isLoadingProducts && products.length === 0 && (
                      <tr><td colSpan={5} className="px-8 py-12 text-center text-sm text-slate-400">No se encontraron productos.</td></tr>
                    )}
                    {products?.map((product: any) => {
                      const stock = Number(product.stock_quantity || product.stock || 0);
                      const minStock = Number(product.minimum_stock ?? product.minimumStock ?? 0);
                      const isLowStock = minStock > 0 && stock <= minStock;

                      return (
                        <tr key={product.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.01] transition-colors text-sm group">
                            <td className="px-8 py-6">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-white/5 overflow-hidden border border-slate-100 dark:border-white/10 shrink-0">
                                        <img src={getAssetUrl(product.images?.[0])} alt="" className="w-full h-full object-cover" />
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="font-black text-slate-800 dark:text-white uppercase tracking-tight">{product.name}</span>
                                        <span className="text-[9px] text-slate-400 font-bold uppercase mt-0.5 tracking-tighter">{product.category?.name || 'General'}</span>
                                    </div>
                                </div>
                            </td>
                            <td className="px-8 py-6 font-mono font-bold text-[10px] text-slate-400">
                                {product.sku}
                            </td>
                            <td className="px-8 py-6 text-center">
                                <span className={`text-lg font-black ${!isLowStock ? 'text-slate-700 dark:text-white' : 'text-red-500'}`}>
                                  {stock}
                                </span>
                                {minStock > 0 && <p className="text-[8px] text-slate-400 font-bold mt-1 uppercase tracking-tighter">Mín: {minStock}</p>}
                            </td>
                            <td className="px-8 py-6 text-right">
                                <div className="flex flex-col">
                                  <span className="text-xs font-black text-brand-primary">V: RD$ {Number(product.price).toLocaleString()}</span>
                                  <span className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">C: RD$ {Number(product.cost || 0).toLocaleString()}</span>
                                </div>
                            </td>
                            <td className="px-8 py-6 text-center">
                                <span className={`text-[9px] font-black px-3 py-1.5 rounded-xl uppercase tracking-widest ${
                                  stock <= 0
                                    ? 'bg-red-500/20 text-red-600 border border-red-500/20'
                                    : isLowStock
                                      ? 'bg-amber-500/10 text-amber-500'
                                      : 'bg-emerald-500/10 text-emerald-500'
                                }`}>
                                  {stock <= 0 ? 'Agotado' : !isLowStock ? 'Suficiente' : 'Stock Bajo'}
                                </span>
                            </td>
                        </tr>
                      );
                    })}
                </tbody>
            </table>
            </>
          )}

          {/* VISTA MOVIMIENTOS */}
          {activeTab === 'movements' && (
            <>
            <div className="divide-y divide-slate-100 p-3 dark:divide-white/5 xl:hidden">
              {isLoadingMovements ? (
                <div className="flex justify-center py-10">
                  <span className="sr-only">Cargando movimientos</span>
                  <div className="h-7 w-7 animate-spin rounded-full border-2 border-brand-primary/20 border-t-brand-primary" />
                </div>
              ) : isMovementsError ? (
                <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
                  <p className="text-sm text-slate-500 dark:text-slate-400">No se pudo cargar el historial.</p>
                  <button
                    type="button"
                    onClick={() => void refetchMovements()}
                    className="min-h-11 rounded-xl bg-brand-primary/10 px-4 text-sm font-semibold text-brand-primary"
                  >
                    Reintentar
                  </button>
                </div>
              ) : movements.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">
                  No se encontraron movimientos con los filtros aplicados.
                </p>
              ) : movements.map((move: any) => {
                const isEntry = move.type === 'entry';
                return (
                  <article key={move.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="rounded-2xl border border-slate-200 p-4 dark:border-white/10">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[10px] font-medium text-slate-400">
                            {new Date(move.created_at).toLocaleString('es-DO', { dateStyle: 'medium', timeStyle: 'short' })}
                          </p>
                          <h2 className="mt-1 break-words text-sm font-bold text-slate-800 dark:text-white">
                            {move.product?.name || 'Producto'}
                          </h2>
                          <p className="mt-0.5 break-all font-mono text-[10px] text-slate-500">
                            {move.product?.sku}
                          </p>
                        </div>
                        <span className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          isEntry
                            ? 'bg-emerald-500/10 text-emerald-600'
                            : 'bg-red-500/10 text-red-500'
                        }`}>
                          {isEntry
                            ? <ArrowUpRight className="h-3.5 w-3.5" />
                            : <ArrowDownRight className="h-3.5 w-3.5" />}
                          {isEntry ? 'Entrada' : 'Salida'}
                        </span>
                      </div>
                      <div className="mt-3 flex items-end justify-between gap-3 border-t border-slate-100 pt-3 dark:border-white/5">
                        <div className="min-w-0">
                          <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">Referencia</p>
                          <p className="mt-0.5 break-words text-xs text-slate-600 dark:text-slate-300">
                            {move.reason || move.reference || 'Sin referencia'}
                          </p>
                        </div>
                        <p className={`shrink-0 text-lg font-black ${isEntry ? 'text-emerald-600' : 'text-red-500'}`}>
                          {isEntry ? '+' : '-'}{Math.abs(Number(move.quantity || 0))}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            <table className="hidden w-full min-w-[900px] text-left xl:table">
                <thead>
                    <tr className="text-slate-400 dark:text-gray-500 text-[10px] uppercase tracking-[2px] font-black bg-slate-50/50 dark:bg-white/[0.02] border-b border-slate-100 dark:border-white/5">
                        <th className="px-8 py-6">Fecha / Hora</th>
                        <th className="px-8 py-6">Tipo</th>
                        <th className="px-8 py-6">Producto</th>
                        <th className="px-8 py-6 text-center">Cantidad</th>
                        <th className="px-8 py-6">Origen / Referencia</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                    {!isLoadingMovements && !isMovementsError && movements.length === 0 ? (
                      <tr><td colSpan={5} className="px-8 py-32 text-center text-slate-400 italic">No se encontraron movimientos con los filtros aplicados.</td></tr>
                    ) : movements.map((move: any) => (
                    <tr key={move.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.01] transition-colors text-sm">
                        <td className="px-8 py-6">
                          <div className="flex flex-col text-[10px] font-bold">
                            <span className="text-slate-700 dark:text-gray-300">{new Date(move.created_at).toLocaleDateString()}</span>
                            <span className="text-slate-400">{new Date(move.created_at).toLocaleTimeString()}</span>
                          </div>
                        </td>
                        <td className="px-8 py-6">
                            <div className="flex items-center gap-2">
                              {move.type === 'entry' ? (
                                <ArrowUpRight className="w-4 h-4 text-emerald-500" />
                              ) : (
                                <ArrowDownRight className="w-4 h-4 text-red-500" />
                              )}
                              <span className={`text-[9px] font-black uppercase tracking-widest ${move.type === 'entry' ? 'text-emerald-500' : 'text-red-500'}`}>
                                  {move.type === 'entry' ? 'Entrada' : 'Salida'}
                              </span>
                            </div>
                        </td>
                        <td className="px-8 py-6">
                          <div className="flex flex-col">
                            <span className="font-black text-slate-700 dark:text-white uppercase text-xs">{move.product?.name}</span>
                            <span className="text-[9px] text-slate-400 font-mono">{move.product?.sku}</span>
                          </div>
                        </td>
                        <td className={`px-8 py-6 text-center font-black ${move.quantity > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                            {move.quantity > 0 ? `+${move.quantity}` : move.quantity}
                        </td>
                        <td className="px-8 py-6">
                          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-tighter">{move.reason}</span>
                        </td>
                    </tr>
                    ))}
                </tbody>
            </table>
            {isLoadingMovements && (
              <div className="hidden justify-center py-12 xl:flex">
                <div className="h-7 w-7 animate-spin rounded-full border-2 border-brand-primary/20 border-t-brand-primary" />
              </div>
            )}
            {isMovementsError && (
              <div role="alert" className="hidden items-center justify-center gap-3 py-8 text-center xl:flex">
                <p className="text-sm text-slate-500 dark:text-slate-400">No se pudo cargar el historial.</p>
                <button type="button" onClick={() => void refetchMovements()} className="text-sm font-semibold text-brand-primary">
                  Reintentar
                </button>
              </div>
            )}
            {movementsData?.last_page > 1 && !isMovementsError && (
              <div className="flex flex-col gap-3 border-t border-slate-100 p-3 dark:border-white/5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                <p className="text-center text-xs text-slate-500 dark:text-slate-400 sm:text-left">
                  Página {movementsData.current_page} de {movementsData.last_page}
                  {movementsData.total ? ` · ${movementsData.total} movimientos` : ''}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMovementPage(Math.max(1, Number(movementsData.current_page) - 1))}
                    disabled={Number(movementsData.current_page) <= 1}
                    className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5 sm:flex-none"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Anterior
                  </button>
                  <button
                    type="button"
                    onClick={() => setMovementPage(Math.min(Number(movementsData.last_page), Number(movementsData.current_page) + 1))}
                    disabled={Number(movementsData.current_page) >= Number(movementsData.last_page)}
                    className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5 sm:flex-none"
                  >
                    Siguiente
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
            </>
          )}

          {/* VISTA SUGERENCIAS */}
          {activeTab === 'reorder' && (
            <div className="p-3 sm:p-6 xl:p-10">
              <div className="mb-6 flex flex-col gap-4 print:hidden sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3 sm:gap-5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-500 sm:h-16 sm:w-16">
                    <AlertTriangle className="h-6 w-6 sm:h-8 sm:w-8" />
                  </div>
                  <div>
                    <h3 className="text-base font-black uppercase tracking-tighter text-amber-600 sm:text-lg">Sugerencias de Compra</h3>
                    <p className="mt-1 text-[10px] font-bold uppercase text-amber-600/70 sm:text-xs sm:tracking-widest">
                      {lowStockProducts.length} productos requieren reposición inmediata.
                    </p>
                  </div>
                </div>
                <button 
                  onClick={handlePrintList}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-3 text-xs font-black uppercase text-white shadow-xl shadow-slate-900/20 transition-all hover:bg-slate-700 sm:w-auto sm:gap-3 sm:rounded-2xl sm:px-6"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir Lista de Compra
                </button>
              </div>

              {/* VISTA PARA IMPRESIÓN */}
              <div className="hidden print:block">
                <div className="text-center mb-10">
                  <h2 className="text-3xl font-black uppercase tracking-tighter text-black">Pedido Sugerido de Mercancía</h2>
                  <p className="text-xs font-bold uppercase text-slate-500 mt-2">Garabito Shop RD | Control de Suministros</p>
                  <p className="text-[10px] text-slate-400 mt-1">Generado el: {new Date().toLocaleString('es-DO')}</p>
                </div>

                {Object.entries(productsByProvider).map(([provider, items]) => (
                  <div key={provider} className="mb-12 break-inside-avoid">
                    <div className="flex items-center gap-2 bg-slate-100 p-3 border-l-4 border-black mb-4">
                      <Building2 className="w-4 h-4 text-black" />
                      <h3 className="text-sm font-black uppercase text-black">Proveedor: {provider}</h3>
                    </div>
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b-2 border-black">
                          <th className="py-2 text-[9px] font-black uppercase">Producto</th>
                          <th className="py-2 text-[9px] font-black uppercase">SKU</th>
                          <th className="py-2 text-[9px] font-black uppercase text-center">Stock</th>
                          <th className="py-2 text-[9px] font-black uppercase text-center">Mín/Máx</th>
                          <th className="py-2 text-[9px] font-black uppercase text-right">Pedido</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map(p => (
                          <tr key={p.id} className="border-b border-slate-200">
                            <td className="py-3 text-xs font-bold text-black">{p.name}</td>
                            <td className="py-3 text-[10px] font-mono text-slate-600">{p.sku}</td>
                            <td className="py-3 text-xs text-center">{p.stock_quantity || p.stock || 0}</td>
                            <td className="py-3 text-[10px] text-center">{p.minimum_stock ?? 0} / {p.maximum_stock ?? 0}</td>
                            <td className="py-3 text-sm text-right font-black text-black">+{p.suggestedOrder}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>

              {/* CARDS VISUALES EN PANTALLA */}
              <div className="grid grid-cols-1 gap-4 print:hidden md:grid-cols-2 xl:grid-cols-3 sm:gap-5">
                {lowStockProducts.length === 0 ? (
                  <div className="col-span-full flex flex-col items-center justify-center gap-4 py-16 text-center opacity-50 sm:py-24">
                    <CheckCircle2 className="h-12 w-12 text-emerald-500 sm:h-16 sm:w-16" />
                    <p className="text-xs font-black uppercase italic tracking-widest text-slate-400 sm:text-sm">Niveles de stock correctos.</p>
                  </div>
                ) : lowStockProducts.map((p: any) => (
                  <div key={p.id} className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-brand-primary/20 dark:border-white/5 dark:bg-white/[0.02] sm:rounded-[28px] sm:p-5">
                    <div className="flex gap-4 mb-4">
                      <div className="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 overflow-hidden shrink-0">
                        <img src={getAssetUrl(p.images?.[0])} className="w-full h-full object-cover" alt="" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-black text-slate-800 dark:text-white uppercase truncate tracking-tight">{p.name}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <Hash className="w-3 h-3 text-slate-400" />
                          <span className="text-[9px] text-slate-400 font-bold font-mono">{p.sku}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mb-4 flex items-center gap-2 px-3 py-1.5 bg-slate-50 dark:bg-white/5 rounded-lg border border-slate-100 dark:border-white/5">
                        <Building2 className="w-3 h-3 text-slate-400" />
                        <span className="text-[9px] font-black text-slate-500 uppercase truncate">{p.providerName}</span>
                    </div>

                    <div className="mb-4 grid grid-cols-2 gap-3 sm:mb-5 sm:gap-4">
                      <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-center dark:border-white/5 dark:bg-white/5 sm:p-4">
                        <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Mínimo: {p.minimum_stock ?? 0}</p>
                        <p className="text-2xl font-black text-red-500">{p.stock_quantity || p.stock || 0}</p>
                        <p className="text-[8px] font-bold text-slate-400 uppercase mt-1">Actual</p>
                      </div>
                      <div className="rounded-2xl border border-brand-primary/10 bg-brand-primary/5 p-3 text-center sm:p-4">
                        <p className="text-[8px] font-black text-brand-primary uppercase mb-1">Máximo: {p.maximum_stock ?? 0}</p>
                        <p className="text-2xl font-black text-brand-primary">+{p.suggestedOrder}</p>
                        <p className="text-[8px] font-bold text-brand-primary uppercase mt-1">Sugerido</p>
                      </div>
                    </div>

                    <button 
                      onClick={() => navigate('/admin/compras/nueva')}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-brand-primary/10 py-3 text-[10px] font-black uppercase tracking-wide text-brand-primary transition-all hover:bg-brand-primary hover:text-white sm:tracking-[2px]"
                    >
                      Generar Factura Compra <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body { background: white !important; color: black !important; }
          .print\\:hidden { display: none !important; }
          nav, aside, header, footer, .tabs-container { display: none !important; }
          .bg-white, .dark\\:bg-\\[\\#0B0F1A\\] { background: transparent !important; border: none !important; box-shadow: none !important; }
          .overflow-x-auto { overflow: visible !important; }
          @page { margin: 1cm; size: auto; }
          .break-inside-avoid { page-break-inside: avoid; }
        }
      `}} />
    </div>
  );
};

export default AdminInventory;
