import React, { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import { 
  Plus, 
  Trash2, 
  Search, 
  Loader2, 
  ArrowLeft,
  Calculator,
  Check,
  Building2,
  PackageSearch,
  ChevronRight,
  Receipt,
  Clock,
  TrendingUp,
  FileText,
  AlertCircle,
  Barcode
} from 'lucide-react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useForm, useFieldArray, useWatch } from 'react-hook-form';
import SEO from '../../components/common/SEO';
import { useProviders } from '../../hooks/useProviders';
import { useProducts } from '../../hooks/useProducts';
import { useCreatePurchaseInvoice, usePurchaseInvoice, useUpdatePurchaseInvoice } from '../../hooks/usePurchaseInvoices';
import { useNotificationStore } from '../../store/useNotificationStore';
import type { Product, Provider } from '../../types';
import { getAssetUrl } from '../../utils/asset';

interface InvoiceItem {
  id?: number;
  product_id: number;
  product_name: string;
  product_description: string;
  sku: string;
  quantity: number;
  unit_cost: number;
  selling_price: number;
  discount: number;
  tax: number;
  subtotal: number;
  total: number;
}

interface PurchaseInvoiceFormData {
  provider_id: string;
  invoice_number: string;
  invoice_date: string;
  payment_terms_days: number;
  notes: string;
  details: InvoiceItem[];
}

interface PurchaseInvoiceApiError {
  message?: string;
  errors?: Record<string, string | string[]>;
}

const AdminPurchaseInvoiceForm: React.FC = () => {
  const [isWideScreen, setIsWideScreen] = useState(() => window.innerWidth >= 1280);
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();
  const location = useLocation();
  const addNotification = useNotificationStore(state => state.addNotification);
  
  const { data: existingInvoice, isLoading: isLoadingInvoice } = usePurchaseInvoice(Number(id));

  useEffect(() => {
    const handleResize = () => setIsWideScreen(window.innerWidth >= 1280);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Refs para flujo rápido de teclado
  const productInputRef = useRef<HTMLInputElement>(null);
  const qtyInputRef = useRef<HTMLInputElement>(null);
  const costInputRef = useRef<HTMLInputElement>(null);

  // --- Proveedores ---
  const [providerSearch, setProviderSearch] = useState('');
  const [showProviderResults, setShowProviderResults] = useState(false);
  const providerSearchRef = useRef<HTMLDivElement>(null);
  const { data: providersData } = useProviders({ search: providerSearch, is_active: true });

  // --- Productos (Búsqueda en Catálogo Maestro) ---
  const [productSearch, setProductSearch] = useState('');
  const [showProductResults, setShowProductResults] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [tempQty, setTempQty] = useState<number | string>(1);
  const [tempCost, setTempCost] = useState<number | string>(0);
  
  const { data: productsDataRaw, isLoading: isLoadingProducts } = useProducts({ 
    search: productSearch,
    admin: true 
  });

  const productsData = useMemo(() => {
    if (!productsDataRaw) return [];
    return Array.isArray(productsDataRaw) ? productsDataRaw : productsDataRaw.data || [];
  }, [productsDataRaw]);

  // --- Formulario ---
  const createMutation = useCreatePurchaseInvoice();
  const updateMutation = useUpdatePurchaseInvoice();

  const { register, control, handleSubmit, setValue, watch, trigger, reset, formState: { errors } } = useForm<PurchaseInvoiceFormData>({
    defaultValues: {
      invoice_date: new Date().toISOString().split('T')[0],
      payment_terms_days: 30,
      details: [],
      provider_id: ''
    }
  });

  const { fields, append, remove } = useFieldArray({ control, name: "details" });
  const watchedDetails = useWatch({ control, name: 'details' });
  const watchedDate = watch('invoice_date');
  const watchedTerms = watch('payment_terms_days');
  const selectedProviderId = watch('provider_id');

  useEffect(() => {
    if (isEdit && existingInvoice) {
      reset({
        provider_id: existingInvoice.provider_id.toString(),
        invoice_number: existingInvoice.invoice_number,
        invoice_date: existingInvoice.invoice_date.split('T')[0],
        payment_terms_days: existingInvoice.payment_terms_days,
        notes: existingInvoice.notes || '',
        details: existingInvoice.details.map((d: any) => ({
          id: d.id,
          product_id: d.product_id,
          product_name: d.product?.name || '',
          product_description: d.product?.description || '',
          sku: d.product?.sku || '',
          quantity: d.quantity,
          unit_cost: d.unit_cost,
          selling_price: d.product?.price || 0,
          tax: 18,
          subtotal: d.subtotal,
          total: d.total,
          discount: d.discount || 0
        }))
      });
      setProviderSearch(existingInvoice.provider?.commercial_name || '');
    }
  }, [isEdit, existingInvoice, reset]);

  // Detección de SKU exacto (Escaner)
  useEffect(() => {
    if (productSearch.length > 2 && productsData.length > 0 && !selectedProduct) {
      const match = productsData.find(p => p.sku.toLowerCase() === productSearch.toLowerCase());
      if (match) handleSelectProduct(match);
    }
  }, [productSearch, productsData]);

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setProductSearch(product.name);
    setTempCost(product.cost || 0);
    setShowProductResults(false);
    setTimeout(() => {
        qtyInputRef.current?.focus();
        qtyInputRef.current?.select();
    }, 50);
  };

  const handleAddItem = () => {
    if (!selectedProduct) return;
    if (fields.some(f => f.product_id === selectedProduct.id)) {
      addNotification('warning', 'Este producto ya está en la lista.');
      resetQuickAdd();
      return;
    }

    const qty = Number(tempQty);
    const cost = Number(tempCost);
    if (!Number.isInteger(qty) || qty < 1) {
      addNotification('error', 'La cantidad debe ser un número entero mayor que cero.');
      return;
    }
    if (!Number.isFinite(cost) || cost < 0) {
      addNotification('error', 'El costo unitario no puede ser negativo.');
      return;
    }
    const subtotal = qty * cost;

    append({
      product_id: selectedProduct.id as number,
      product_name: selectedProduct.name,
      product_description: selectedProduct.description || '',
      sku: selectedProduct.sku,
      quantity: qty,
      unit_cost: cost,
      selling_price: selectedProduct.price,
      discount: 0,
      tax: 18, 
      subtotal: subtotal,
      total: subtotal * 1.18
    });

    resetQuickAdd();
  };

  const resetQuickAdd = () => {
    setProductSearch('');
    setSelectedProduct(null);
    setTempQty(1);
    setTempCost(0);
    setTimeout(() => productInputRef.current?.focus(), 10);
  };

  const totals = useMemo(() => {
    return (watchedDetails || []).reduce((acc, item) => {
      const sub = Number(item.quantity || 0) * Number(item.unit_cost || 0);
      const tAmount = sub * (Number(item.tax || 0) / 100);
      const unitProfit = Number(item.selling_price || 0) - Number(item.unit_cost || 0);
      acc.subtotal += sub;
      acc.taxes += tAmount;
      acc.total += (sub + tAmount);
      acc.estimatedProfit += (unitProfit * Number(item.quantity || 0));
      return acc;
    }, { subtotal: 0, taxes: 0, total: 0, estimatedProfit: 0 });
  }, [watchedDetails]);

  const dueDate = useMemo(() => {
    if (!watchedDate) return null;
    const date = new Date(watchedDate);
    date.setMinutes(date.getMinutes() + date.getTimezoneOffset());
    date.setDate(date.getDate() + Number(watchedTerms || 0));
    return date;
  }, [watchedDate, watchedTerms]);

  const onFormSubmit = async (data: PurchaseInvoiceFormData) => {
    if (fields.length === 0) return addNotification('error', 'Debe agregar productos.');
    const providerId = Number(data.provider_id);
    if (!Number.isInteger(providerId) || providerId < 1) {
      addNotification('error', 'Selecciona un proveedor válido de la lista.');
      return;
    }

    const invalidDetail = data.details.some((item) =>
      !Number.isInteger(Number(item.product_id))
      || Number(item.product_id) < 1
      || !Number.isInteger(Number(item.quantity))
      || Number(item.quantity) < 1
      || !Number.isFinite(Number(item.unit_cost))
      || Number(item.unit_cost) < 0,
    );
    if (invalidDetail) {
      addNotification('error', 'Revisa los productos, cantidades y costos de la factura.');
      return;
    }

    try {
      const payload = {
        provider_id: providerId,
        invoice_number: data.invoice_number.trim(),
        invoice_date: data.invoice_date,
        payment_terms_days: Number(data.payment_terms_days),
        notes: data.notes,
        details: data.details.map((item) => {
          const quantity = Number(item.quantity);
          const unitCost = Number(item.unit_cost);
          return {
            product_id: Number(item.product_id),
            quantity,
            unit_cost: unitCost,
            discount: Number(item.discount || 0),
            tax: quantity * unitCost * (Number(item.tax || 0) / 100),
          };
        }),
      };

      if (isEdit) {
        await updateMutation.mutateAsync({ id: Number(id), data: payload });
        addNotification('success', 'Factura actualizada.');
      } else {
        await createMutation.mutateAsync(payload);
        addNotification('success', 'Mercancía ingresada correctamente.');
      }
      navigate('/admin/compras');
    } catch (error) {
      if (axios.isAxiosError<PurchaseInvoiceApiError>(error)) {
        const [field, messages] = Object.entries(error.response?.data?.errors || {})[0] || [];
        if (field && messages) {
          const fieldLabels: Record<string, string> = {
            provider_id: 'Proveedor',
            invoice_number: 'Número de factura',
            invoice_date: 'Fecha de factura',
            payment_terms_days: 'Términos de pago',
            details: 'Productos',
          };
          const fieldLabel = field.startsWith('details.')
            ? 'Detalle del producto'
            : fieldLabels[field] || 'Datos de la factura';
          const message = Array.isArray(messages) ? messages[0] : messages;
          addNotification('error', `${fieldLabel}: ${message}`);
          return;
        }

        addNotification('error', error.response?.data?.message || 'Error al procesar la factura.');
        return;
      }

      addNotification('error', 'No se pudo procesar la factura. Inténtalo de nuevo.');
    }
  };

  const dropdownRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setShowProductResults(false);
      if (providerSearchRef.current && !providerSearchRef.current.contains(e.target as Node)) setShowProviderResults(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="mx-auto max-w-[1400px] space-y-5 px-4 pb-24 sm:space-y-8 sm:pb-20 md:px-8">
      <SEO title={isEdit ? "Editar Compra | Admin" : "Nueva Compra | Admin"} />
      
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-white/5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:pb-6">
        <div className="flex min-w-0 items-center gap-3 sm:gap-5">
          <button
            type="button"
            aria-label="Volver a compras"
            onClick={() => navigate('/admin/compras')}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition-all hover:text-brand-primary dark:border-white/10 dark:bg-white/5"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="break-words text-lg font-black uppercase tracking-tighter text-slate-800 dark:text-white sm:text-2xl">
              {isEdit ? `Factura #${existingInvoice?.invoice_number}` : 'Nueva Factura de Compra'}
            </h1>
            <p className="mt-1 text-[9px] font-black uppercase leading-tight tracking-widest text-slate-400 sm:text-[10px]">
              Entrada de Inventario y Control de Margen
            </p>
          </div>
        </div>
      </div>

      <form id="purchase-form" onSubmit={handleSubmit(onFormSubmit)} className="mx-auto max-w-5xl space-y-5 sm:space-y-10">
        
        {/* BLOQUE: DOCUMENTO FISCAL */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/5 dark:bg-[#0B0F1A] sm:rounded-[40px] sm:p-8 md:p-10">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-10">
            <div className="relative" ref={providerSearchRef}>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-3 block">Proveedor de Origen</label>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text" placeholder="Buscar por Nombre o RNC..."
                  className={`w-full bg-slate-50 dark:bg-white/5 border-2 ${errors.provider_id ? 'border-red-500' : 'border-transparent'} rounded-2xl py-4 pl-12 pr-12 text-sm font-bold outline-none focus:bg-white focus:ring-4 focus:ring-brand-primary/10 transition-all dark:text-white`}
                  value={providerSearch}
                  onChange={(e) => {
                    setProviderSearch(e.target.value);
                    setShowProviderResults(true);
                    if (!e.target.value) {
                      setValue('provider_id', '', { shouldDirty: true, shouldValidate: true });
                    }
                  }}
                />
                <input type="hidden" {...register('provider_id', { required: 'Seleccione un proveedor de la lista.' })} />
                {selectedProviderId && <div className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center"><Check className="w-3 h-3" /></div>}
              </div>
              {errors.provider_id && (
                <p role="alert" className="mt-2 text-xs font-medium text-red-500">
                  {errors.provider_id.message}
                </p>
              )}
              {showProviderResults && providerSearch && (
                <div className="absolute top-full left-0 w-full mt-2 bg-white dark:bg-[#161B26] border border-slate-200 dark:border-white/10 rounded-[24px] shadow-2xl z-50 overflow-hidden border border-brand-primary/20">
                  {providersData?.data?.map((p: Provider) => (
                    <button key={p.id} type="button" onClick={() => { setValue('provider_id', p.id.toString(), { shouldDirty: true, shouldValidate: true }); setProviderSearch(p.commercial_name); setShowProviderResults(false); trigger('provider_id'); }} className="w-full p-5 text-left hover:bg-brand-primary/5 dark:hover:bg-white/5 border-b border-slate-100 dark:border-white/5 flex justify-between items-center">
                      <div>
                        <p className="font-black text-slate-700 dark:text-white">{p.commercial_name}</p>
                        <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-tighter">RNC: {p.rnc}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-300" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-3 block">No. Comprobante / Factura</label>
              <div className="relative">
                  <Receipt className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input {...register('invoice_number', { required: true })} className="w-full bg-slate-50 dark:bg-white/5 border-2 border-transparent rounded-2xl py-4 pl-12 pr-4 text-sm font-bold outline-none focus:bg-white dark:text-white focus:ring-4 focus:ring-brand-primary/10 transition-all shadow-inner" placeholder="Ej: B0100000001" />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 dark:border-white/5 sm:grid-cols-2 sm:gap-6 md:col-span-2 md:gap-8 md:pt-6">
              <div className="space-y-2 sm:space-y-3">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Fecha de Factura</label>
                <input type="date" {...register('invoice_date', { required: true })} className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl py-4 px-6 text-sm font-bold outline-none dark:text-white focus:ring-4 focus:ring-brand-primary/10 transition-all" />
              </div>
              <div className="space-y-2 sm:space-y-3">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Términos de Crédito</label>
                <select {...register('payment_terms_days', { valueAsNumber: true, min: 0 })} className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl py-4 px-6 text-sm font-bold outline-none dark:text-white appearance-none cursor-pointer focus:ring-4 focus:ring-brand-primary/10 transition-all">
                  <option value={0}>Contado (Inmediato)</option>
                  <option value={15}>15 días</option>
                  <option value={30}>30 días</option>
                  <option value={45}>45 días</option>
                  <option value={60}>60 días</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* BLOQUE: CARGA DE MERCANCÍA */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/5 dark:bg-[#0B0F1A] sm:rounded-[40px] sm:p-8 md:p-10">
          <h2 className="mb-5 flex items-center gap-2 text-[10px] font-black uppercase tracking-[2px] text-slate-400 sm:mb-8">
            <PackageSearch className="w-4 h-4 text-brand-primary" /> Entrada de Mercancía
          </h2>

          {/* BARRA DE ENTRADA ULTRA-RÁPIDA */}
          <div className="mb-6 rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-white/5 dark:bg-white/[0.02] sm:mb-10 sm:rounded-[32px] sm:p-8">
              <div className="grid grid-cols-2 items-end gap-4 sm:gap-6 md:grid-cols-12" ref={dropdownRef}>
                  <div className="relative col-span-2 md:col-span-6">
                      <label className="text-[9px] font-black text-slate-400 uppercase mb-3 block ml-1">Producto o Escáner</label>
                      <div className="relative">
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <input 
                              ref={productInputRef} type="text" placeholder="Escribe nombre o SKU..."
                              className="min-h-12 w-full rounded-2xl border-none bg-white py-3 pl-12 pr-3 text-sm font-bold shadow-inner transition-all focus:ring-4 focus:ring-brand-primary/10 dark:bg-[#161B26] dark:text-white"
                              value={productSearch}
                              onChange={(e) => { setProductSearch(e.target.value); setShowProductResults(true); if(selectedProduct) setSelectedProduct(null); }}
                              onFocus={() => setShowProductResults(true)}
                              onKeyDown={(e) => e.key === 'Enter' && handleAddItem()}
                          />
                      </div>
                      {showProductResults && productSearch && !selectedProduct && (
                          <div className="absolute top-full left-0 w-full mt-2 bg-white dark:bg-[#1C2333] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl z-50 max-h-64 overflow-y-auto border border-brand-primary/20">
                              {productsData.map((p: Product) => (
                                  <button key={p.id} type="button" onClick={() => handleSelectProduct(p)} className="w-full p-4 text-left hover:bg-brand-primary/5 dark:hover:bg-white/5 border-b border-slate-100 dark:border-white/5 flex items-center gap-4 transition-colors group">
                                      <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-white/10 overflow-hidden border shrink-0 group-hover:scale-105 transition-transform">
                                          <img src={getAssetUrl(p.images?.[0])} className="w-full h-full object-cover" alt="" />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                          <p className="font-black text-slate-700 dark:text-white text-sm truncate">{p.name}</p>
                                          <p className="text-[10px] text-slate-400 font-mono font-bold uppercase">{p.sku}</p>
                                      </div>
                                      <div className="text-right">
                                          <p className="text-[8px] font-black text-slate-400 uppercase mb-0.5">Precio Venta</p>
                                          <p className="text-xs font-black text-brand-primary">RD$ {Number(p.price).toLocaleString()}</p>
                                      </div>
                                  </button>
                              ))}
                          </div>
                      )}
                  </div>
                  <div className="md:col-span-2">
                      <label className="text-[9px] font-black text-slate-400 uppercase mb-3 block text-center tracking-tighter">Cant.</label>
                      <input ref={qtyInputRef} type="number" min="1" step="1" className="min-h-12 w-full rounded-2xl border-none bg-white py-3 text-center text-sm font-black shadow-inner focus:ring-4 focus:ring-brand-primary/10 dark:bg-[#161B26] dark:text-white" value={tempQty} onChange={(e) => setTempQty(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && costInputRef.current?.focus()} />
                  </div>
                  <div className="md:col-span-3">
                      <label className="text-[9px] font-black text-slate-400 uppercase mb-3 block text-center tracking-tighter">Costo Unit. Factura</label>
                      <input ref={costInputRef} type="number" min="0" step="0.01" className="min-h-12 w-full rounded-2xl border-none bg-white py-3 text-center text-sm font-black shadow-inner focus:ring-4 focus:ring-brand-primary/10 dark:bg-[#161B26] dark:text-white" value={tempCost} onChange={(e) => setTempCost(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddItem()} />
                  </div>
                  <div className="col-span-2 md:col-span-1">
                      <button type="button" onClick={handleAddItem} disabled={!selectedProduct} className="w-full h-[52px] bg-brand-primary text-white rounded-2xl flex items-center justify-center transition-all disabled:opacity-30 shadow-lg shadow-brand-primary/20 hover:scale-105 active:scale-95">
                          <Plus className="w-6 h-6" />
                      </button>
                  </div>
              </div>

              {/* SUTIL PREVIEW DEL PRODUCTO SELECCIONADO */}
              {selectedProduct && (
                <div className="mt-6 p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl flex items-start gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="w-12 h-12 rounded-xl bg-white p-1 border overflow-hidden shrink-0 shadow-sm">
                        <img src={getAssetUrl(selectedProduct.images?.[0])} className="w-full h-full object-contain" alt="" />
                    </div>
                    <div className="flex-1">
                        <div className="flex justify-between items-start">
                            <h4 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-tight">{selectedProduct.name}</h4>
                            <div className="text-right">
                                <p className="text-[8px] font-black text-slate-500 uppercase">Precio Venta Público</p>
                                <p className="text-sm font-black text-slate-800 dark:text-white leading-none">RD$ {Number(selectedProduct.price).toLocaleString()}</p>
                            </div>
                        </div>
                        <div className="mt-2 flex items-center gap-3">
                            <div className="flex items-center gap-2 text-emerald-600">
                              <TrendingUp className="w-3.5 h-3.5" />
                              <span className="text-[10px] font-black uppercase">Ganancia Bruta: RD$ {(Number(selectedProduct.price) - Number(tempCost || 0)).toLocaleString()} / ud.</span>
                            </div>
                        </div>
                    </div>
                </div>
              )}
          </div>

          {/* TABLA DE RENGLONES - UX LIMPIA */}
          {!isWideScreen ? (
          <div className="grid gap-3">
            {fields.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-10 text-center text-slate-400 sm:py-14">
                <PackageSearch className="h-9 w-9 text-slate-300" />
                <p className="text-xs font-medium italic">Agrega productos desde el buscador.</p>
              </div>
            ) : fields.map((field, index) => {
              const unitProfit = Number(field.selling_price || 0) - Number(watchedDetails?.[index]?.unit_cost || 0);
              const totalProfit = unitProfit * Number(watchedDetails?.[index]?.quantity || 0);
              const quantity = Number(watchedDetails?.[index]?.quantity || 0);
              const unitCost = Number(watchedDetails?.[index]?.unit_cost || 0);

              return (
                <article key={field.id} className="min-w-0 rounded-2xl border border-slate-200 p-4 dark:border-white/10">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words text-sm font-bold text-slate-800 dark:text-white">{field.product_name}</h3>
                      <p className="mt-1 break-all font-mono text-[10px] font-bold text-slate-400">{field.sku}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      aria-label={`Quitar ${field.product_name} de la factura`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-500 transition-colors hover:bg-red-500/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 dark:border-white/5">
                    <label className="min-w-0 text-[9px] font-bold uppercase text-slate-400">
                      Cantidad
                      <input
                        type="number"
                        min="1"
                        step="1"
                        aria-label={`Cantidad de ${field.product_name}`}
                        {...register(`details.${index}.quantity` as const, { valueAsNumber: true, required: true, min: 1 })}
                        className="mt-1 min-h-11 w-full rounded-xl border-none bg-slate-50 p-2.5 text-center text-xs font-black text-slate-800 focus:ring-2 focus:ring-brand-primary/50 dark:bg-white/5 dark:text-white"
                      />
                    </label>
                    <label className="min-w-0 text-[9px] font-bold uppercase text-slate-400">
                      Costo unitario
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        aria-label={`Costo unitario de ${field.product_name}`}
                        {...register(`details.${index}.unit_cost` as const, { valueAsNumber: true, required: true, min: 0 })}
                        className="mt-1 min-h-11 w-full rounded-xl border-none bg-slate-50 p-2.5 text-center text-xs font-black text-slate-800 focus:ring-2 focus:ring-brand-primary/50 dark:bg-white/5 dark:text-white"
                      />
                    </label>
                  </div>

                  <div className="mt-3 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[9px] font-bold uppercase text-slate-400">Ganancia estimada</p>
                      <p className={`mt-1 text-xs font-black ${unitProfit >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                        RD$ {unitProfit.toLocaleString()} / unidad
                      </p>
                      <p className="text-[9px] font-bold text-slate-400">Lote: RD$ {totalProfit.toLocaleString()}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[9px] font-bold uppercase text-slate-400">Subtotal</p>
                      <p className="mt-1 text-sm font-black text-slate-800 dark:text-white">
                        RD$ {(quantity * unitCost).toLocaleString('es-DO', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="text-slate-400 text-[10px] font-black uppercase tracking-[2px] border-b border-slate-100 dark:border-white/5">
                  <th className="pb-6 px-4">Descripción del Producto</th>
                  <th className="pb-6 px-4 text-center">Cant.</th>
                  <th className="pb-6 px-4 text-center">Costo Unit.</th>
                  <th className="pb-6 px-4 text-center">Ganancia</th>
                  <th className="pb-6 px-4 text-right">Subtotal</th>
                  <th className="pb-6 px-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                {fields.length === 0 ? (
                  <tr><td colSpan={6} className="py-24 text-center text-slate-400 font-medium italic">Empieza escaneando un producto o escribiendo su nombre arriba.</td></tr>
                ) : fields.map((field, index) => {
                  const unitProfit = Number(field.selling_price || 0) - Number(watchedDetails?.[index]?.unit_cost || 0);
                  const totalProfit = unitProfit * Number(watchedDetails?.[index]?.quantity || 0);
                  
                  return (
                    <tr key={field.id} className="group hover:bg-slate-50/50 dark:hover:bg-white/[0.01] transition-colors">
                      <td className="py-6 px-4">
                        <p className="font-bold dark:text-white text-sm leading-none mb-1.5">{field.product_name}</p>
                        <div className="flex items-center gap-2">
                           <Barcode className="w-3 h-3 text-slate-300" />
                           <p className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-tighter">{field.sku}</p>
                        </div>
                      </td>
                      <td className="py-6 px-4 w-28">
                        <input type="number" min="1" step="1" {...register(`details.${index}.quantity` as const, { valueAsNumber: true, required: true, min: 1 })} className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-xl p-2.5 text-xs font-black text-center dark:text-white focus:ring-2 focus:ring-brand-primary/50" />
                      </td>
                      <td className="py-6 px-4 w-36">
                        <input type="number" min="0" step="0.01" {...register(`details.${index}.unit_cost` as const, { valueAsNumber: true, required: true, min: 0 })} className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-xl p-2.5 text-xs font-black text-center dark:text-white focus:ring-2 focus:ring-brand-primary/50" />
                      </td>
                      <td className="py-6 px-4 text-center">
                        <div className="flex flex-col items-center">
                          <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase ${unitProfit >= 0 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                            RD$ {Math.abs(unitProfit).toLocaleString()}
                          </span>
                          <span className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-tighter opacity-50">Total: RD$ {totalProfit.toLocaleString()}</span>
                        </div>
                      </td>
                      <td className="py-6 px-4 text-right font-black text-slate-700 dark:text-gray-200">
                        RD$ {(Number(watchedDetails?.[index]?.quantity || 0) * Number(watchedDetails?.[index]?.unit_cost || 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-6 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => remove(index)}
                          aria-label={`Quitar ${field.product_name} de la factura`}
                          className="rounded-xl p-2.5 text-slate-400 transition-all hover:bg-red-500/10 hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )}
        </section>

        {/* PANEL DE NEGOCIO (Resumen de Operación) - AHORA DEBAJO */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/5 dark:bg-[#0B0F1A] sm:rounded-[40px] sm:p-8 md:p-10">
          <h2 className="mb-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-[2px] text-slate-400 sm:mb-10">
            <Calculator className="w-4 h-4 text-brand-primary" /> Resumen de Operación
          </h2>
          
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-8 lg:grid-cols-3 lg:gap-10">
            <div className="space-y-6">
              <div className="flex justify-between items-center text-sm">
                 <span className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Artículos Diferentes</span>
                 <span className="font-black dark:text-white">{fields.length}</span>
              </div>
              
              <div className="pt-6 border-t border-slate-100 dark:border-white/5">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Inversión de Capital</p>
                <p className="text-2xl font-black text-brand-primary sm:text-4xl">RD$ {totals.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
              </div>
            </div>

            <div className="p-6 bg-emerald-500/5 rounded-[32px] border border-emerald-500/10 flex flex-col justify-center">
              <div className="flex items-center gap-3 mb-2">
                 <TrendingUp className="w-4 h-4 text-emerald-500" />
                 <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Ganancia Bruta Proyectada</span>
              </div>
              <p className="text-2xl font-black text-emerald-500 sm:text-3xl">RD$ {totals.estimatedProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
              <p className="text-[9px] text-emerald-600/50 font-bold mt-2 uppercase leading-relaxed">Beneficio neto estimado tras vender el lote total.</p>
            </div>

            <div className="space-y-4">
              <div className="flex flex-col gap-3 p-6 bg-slate-50 dark:bg-white/5 rounded-[32px] border border-slate-100 dark:border-white/5">
                  <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                          <Clock className="w-4 h-4 text-slate-400" />
                          <span className="text-[10px] font-black text-slate-500 uppercase">Vencimiento</span>
                      </div>
                      <span className="text-sm font-black text-blue-500 uppercase">
                        {dueDate ? dueDate.toLocaleDateString('es-DO', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Inmediato'}
                      </span>
                  </div>
              </div>

            </div>

            <div className="md:col-span-2 lg:col-span-3">
              <div className="grid gap-3 pt-6 border-t border-slate-100 dark:border-white/5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Notas Internas de Recepción</label>
                  <textarea {...register('notes')} className="w-full bg-slate-50 dark:bg-white/5 border-2 border-transparent rounded-2xl p-4 text-xs font-medium outline-none dark:text-white min-h-[80px] resize-none focus:bg-white transition-all shadow-inner" placeholder="Escribe observaciones del lote..." />
              </div>
            </div>
          </div>
        </section>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={createMutation.isPending || updateMutation.isPending || fields.length === 0}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-brand-primary px-5 py-3 text-xs font-black uppercase text-white shadow-xl shadow-brand-primary/20 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 sm:w-auto sm:px-8 sm:py-4"
          >
            {createMutation.isPending || updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {isEdit ? 'Guardar Cambios' : 'Finalizar Registro'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminPurchaseInvoiceForm;
