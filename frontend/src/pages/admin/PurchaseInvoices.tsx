import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Plus, 
  Loader2,
  FileText,
  Trash2,
  Edit,
  AlertCircle,
  Printer,
  Calendar,
  Filter,
  ArrowUpDown,
  Building2,
  Clock,
  ChevronDown,
  CheckCircle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { 
  usePurchaseInvoices, 
  useDeletePurchaseInvoice,
  useUpdatePurchaseInvoiceStatus 
} from '../../hooks/usePurchaseInvoices';
import { useProviders } from '../../hooks/useProviders';
import SEO from '../../components/common/SEO';
import type { PurchaseInvoice, Provider } from '../../types';
import { useNotificationStore } from '../../store/useNotificationStore';
import { motion, AnimatePresence } from 'framer-motion';

const AdminPurchaseInvoices: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('pending'); // Por defecto pendientes
  const [providerId, setProviderId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [invoiceToDelete, setInvoiceToDelete] = useState<number | null>(null);
  
  const navigate = useNavigate();
  const addNotification = useNotificationStore(state => state.addNotification);
  
  const { data: providersData } = useProviders({ is_active: true });
  
  // Parámetros de consulta para el hook
  const queryParams = useMemo(() => ({
    search: searchTerm,
    status: statusFilter === 'all' ? undefined : statusFilter,
    provider_id: providerId || undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    sort: 'due_date',
    direction: 'asc', // De la más vieja a la más reciente (vencimiento)
    page,
  }), [searchTerm, statusFilter, providerId, dateFrom, dateTo, page]);

  const {
    data: invoicesData,
    isLoading,
    isError,
    refetch,
  } = usePurchaseInvoices(queryParams);
  const currentPage = Number(invoicesData?.current_page ?? page);
  const lastPage = Number(invoicesData?.last_page ?? 1);
  const deleteMutation = useDeletePurchaseInvoice();
  const updateStatusMutation = useUpdatePurchaseInvoiceStatus();

  const handleDelete = async () => {
    if (!invoiceToDelete) return;
    try {
      await deleteMutation.mutateAsync(invoiceToDelete);
      addNotification('success', 'Factura eliminada y stock revertido correctamente');
      setInvoiceToDelete(null);
    } catch (error) {
      addNotification('error', 'Error al eliminar la factura');
    }
  };

  const handleMarkAsPaid = async (id: number) => {
    try {
      await updateStatusMutation.mutateAsync({ id, status: 'paid' });
      addNotification('success', 'Factura marcada como pagada correctamente');
    } catch (error) {
      addNotification('error', 'Error al actualizar el estado de la factura');
    }
  };

  const getDaysRemaining = (dueDate: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getStatusColor = (status: string, dueDate: string) => {
    if (status === 'paid') return 'bg-emerald-500/10 text-emerald-500';
    const days = getDaysRemaining(dueDate);
    if (days < 0) return 'bg-red-500/10 text-red-500';
    if (days <= 5) return 'bg-amber-500/10 text-amber-500';
    return 'bg-blue-500/10 text-blue-500';
  };

  const getStatusLabel = (status: string, dueDate: string) => {
    if (status === 'paid') return 'Pagada';
    const days = getDaysRemaining(dueDate);
    if (days < 0) return 'Vencida';
    if (days === 0) return 'Vence hoy';
    return `Pendiente`;
  };

  const renderInvoiceActions = (invoice: PurchaseInvoice, compact = false) => (
    <div className={compact ? 'grid grid-cols-2 gap-2' : 'flex items-center justify-end gap-2'}>
      {invoice.status !== 'paid' && (
        <button
          type="button"
          onClick={() => handleMarkAsPaid(invoice.id)}
          aria-label={`Marcar factura ${invoice.invoice_number} como pagada`}
          title="Marcar como Pagada"
          className={`${compact ? 'min-h-11 justify-start px-3' : 'p-2.5'} flex items-center gap-2 rounded-xl bg-emerald-500/10 text-emerald-500 transition-all hover:bg-emerald-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50`}
          disabled={updateStatusMutation.isPending}
        >
          <CheckCircle className="h-4 w-4 shrink-0" />
          {compact && <span className="text-[9px] font-bold uppercase">Marcar pagada</span>}
        </button>
      )}
      <button
        type="button"
        onClick={() => navigate(`/admin/compras/${invoice.id}`)}
        aria-label={`Ver e imprimir factura ${invoice.invoice_number}`}
        title="Ver / Imprimir"
        className={`${compact ? 'min-h-11 justify-start px-3' : 'p-2.5'} flex items-center gap-2 rounded-xl bg-slate-50 text-slate-500 transition-all hover:text-brand-primary dark:bg-white/5`}
      >
        <Printer className="h-4 w-4 shrink-0" />
        {compact && <span className="text-[9px] font-bold uppercase">Ver / imprimir</span>}
      </button>
      <button
        type="button"
        onClick={() => navigate(`/admin/compras/editar/${invoice.id}`)}
        aria-label={`Editar factura ${invoice.invoice_number}`}
        title="Editar"
        className={`${compact ? 'min-h-11 justify-start px-3' : 'p-2.5'} flex items-center gap-2 rounded-xl bg-slate-50 text-slate-500 transition-all hover:text-blue-500 dark:bg-white/5`}
      >
        <Edit className="h-4 w-4 shrink-0" />
        {compact && <span className="text-[9px] font-bold uppercase">Editar</span>}
      </button>
      <button
        type="button"
        onClick={() => setInvoiceToDelete(invoice.id)}
        aria-label={`Eliminar factura ${invoice.invoice_number}`}
        title="Eliminar"
        className={`${compact ? 'min-h-11 justify-start px-3' : 'p-2.5'} flex items-center gap-2 rounded-xl bg-red-500/5 text-red-500 transition-all hover:bg-red-500/10`}
      >
        <Trash2 className="h-4 w-4 shrink-0" />
        {compact && <span className="text-[9px] font-bold uppercase">Eliminar</span>}
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1400px] space-y-5 px-4 pb-24 sm:space-y-8 sm:pb-20 md:px-8">
      <SEO title="Control de Facturas de Compras | Admin" />
      
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tighter sm:text-3xl">
            Control de Compras
          </h1>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">
            Gestión de Cuentas por Pagar y Vencimientos
          </p>
        </div>
        <button 
          onClick={() => navigate('/admin/compras/nueva')}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand-primary px-5 py-3 text-xs font-black uppercase text-white shadow-xl shadow-brand-primary/20 transition-all hover:scale-[1.02] active:scale-95 sm:w-auto sm:gap-3 sm:px-8 sm:py-4"
        >
          <Plus className="h-5 w-5 shrink-0" />
          Registrar Compra
        </button>
      </div>

      {/* BARRA DE FILTROS AVANZADA */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/5 dark:bg-[#0B0F1A] sm:rounded-[32px] sm:p-6">
        <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-5">
          
          <div className="lg:col-span-1">
            <label htmlFor="invoice-search" className="text-[9px] font-black text-slate-400 uppercase mb-2 block ml-1">Buscar Factura</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                id="invoice-search"
                type="text"
                placeholder="No. Factura..."
                aria-label="Buscar facturas por número o proveedor"
                className="min-h-11 w-full rounded-xl border-none bg-slate-50 py-3 pl-10 text-xs font-bold outline-none transition-all focus:ring-2 focus:ring-brand-primary/20 dark:bg-white/5 dark:text-white"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="invoice-provider" className="text-[9px] font-black text-slate-400 uppercase mb-2 block ml-1">Proveedor</label>
            <div className="relative">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <select 
                id="invoice-provider"
                aria-label="Filtrar por proveedor"
                value={providerId}
                onChange={(e) => {
                  setProviderId(e.target.value);
                  setPage(1);
                }}
                className="min-h-11 w-full appearance-none rounded-xl border-none bg-slate-50 py-3 pl-10 pr-8 text-xs font-bold outline-none transition-all focus:ring-2 focus:ring-brand-primary/20 dark:bg-white/5 dark:text-white"
              >
                <option value="">Todos los Proveedores</option>
                {providersData?.data?.map((p: Provider) => (
                  <option key={p.id} value={p.id}>{p.commercial_name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div>
            <label htmlFor="invoice-status" className="text-[9px] font-black text-slate-400 uppercase mb-2 block ml-1">Estado</label>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <select 
                id="invoice-status"
                aria-label="Filtrar por estado de pago"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="min-h-11 w-full appearance-none rounded-xl border-none bg-slate-50 py-3 pl-10 pr-8 text-xs font-bold outline-none transition-all focus:ring-2 focus:ring-brand-primary/20 dark:bg-white/5 dark:text-white"
              >
                <option value="all">Ver Todas</option>
                <option value="pending">Solo Pendientes</option>
                <option value="paid">Pagadas</option>
                <option value="overdue">Vencidas</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div>
            <label htmlFor="invoice-date-from" className="text-[9px] font-black text-slate-400 uppercase mb-2 block ml-1">Emisión desde</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                id="invoice-date-from"
                type="date"
                aria-label="Fecha de emisión desde"
                className="min-h-11 w-full rounded-xl border-none bg-slate-50 py-3 pl-10 pr-2 text-xs font-bold outline-none transition-all focus:ring-2 focus:ring-brand-primary/20 dark:bg-white/5 dark:text-white"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="invoice-date-to" className="text-[9px] font-black text-slate-400 uppercase mb-2 block ml-1">Emisión hasta</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                id="invoice-date-to"
                type="date"
                aria-label="Fecha de emisión hasta"
                className="min-h-11 w-full rounded-xl border-none bg-slate-50 py-3 pl-10 pr-2 text-xs font-bold outline-none transition-all focus:ring-2 focus:ring-brand-primary/20 dark:bg-white/5 dark:text-white"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

        </div>
      </section>

      {/* TABLA DE FACTURAS */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/5 dark:bg-[#0B0F1A] sm:rounded-[32px]">
        {isError && !invoicesData?.data ? (
          <div role="alert" className="flex flex-col items-center gap-3 px-5 py-12 text-center">
            <AlertCircle className="h-10 w-10 text-red-500" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">No se pudieron cargar las facturas.</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="min-h-11 rounded-xl bg-brand-primary/10 px-4 text-sm font-bold text-brand-primary"
            >
              Reintentar
            </button>
          </div>
        ) : isLoading ? (
          <div className="flex flex-col items-center justify-center gap-4 py-12 sm:py-32">
            <Loader2 className="h-9 w-9 animate-spin text-brand-primary" />
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Cargando documentos...</p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 p-3 dark:divide-white/5 xl:hidden">
              {invoicesData?.data?.length === 0 ? (
                <div className="flex min-h-52 flex-col items-center justify-center gap-3 px-4 py-10 text-center">
                  <FileText className="h-10 w-10 text-slate-300" />
                  <p className="text-xs font-bold uppercase text-slate-400">No se encontraron facturas con estos filtros.</p>
                </div>
              ) : invoicesData?.data?.map((invoice: PurchaseInvoice) => {
                const days = getDaysRemaining(invoice.due_date);

                return (
                  <article key={invoice.id} className="py-2 first:pt-0 last:pb-0">
                    <div className="rounded-2xl border border-slate-200 p-4 dark:border-white/10 sm:p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="break-all text-sm font-black text-slate-800 dark:text-white">
                            Factura #{invoice.invoice_number}
                          </p>
                          <p className="mt-1 text-[10px] font-bold uppercase text-slate-400">
                            Emitida {new Date(invoice.invoice_date).toLocaleDateString('es-DO', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </p>
                        </div>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-black uppercase ${getStatusColor(invoice.status, invoice.due_date)}`}>
                          {getStatusLabel(invoice.status, invoice.due_date)}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 border-t border-slate-100 pt-3 dark:border-white/5">
                        <div className="min-w-0">
                          <p className="text-[9px] font-bold uppercase text-slate-400">Proveedor</p>
                          <p className="mt-1 break-words text-xs font-bold text-slate-700 dark:text-slate-200">
                            {invoice.provider?.commercial_name || 'Proveedor'}
                          </p>
                          {invoice.provider?.rnc && (
                            <p className="mt-0.5 break-all text-[9px] text-slate-400">RNC: {invoice.provider.rnc}</p>
                          )}
                        </div>
                        <div className="min-w-0 text-right">
                          <p className="text-[9px] font-bold uppercase text-slate-400">Total</p>
                          <p className="mt-1 break-words text-sm font-black text-slate-800 dark:text-white">
                            RD$ {Number(invoice.total_amount).toLocaleString('es-DO', { minimumFractionDigits: 2 })}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] font-bold uppercase text-slate-400">Condición</p>
                          <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {invoice.payment_terms_days === 0 ? 'Contado' : `${invoice.payment_terms_days} días`}
                          </p>
                        </div>
                        <div className="min-w-0 text-right">
                          <p className="text-[9px] font-bold uppercase text-slate-400">Vencimiento</p>
                          <p className={`mt-1 text-xs font-black ${days < 0 ? 'text-red-500' : days <= 5 ? 'text-amber-500' : 'text-slate-700 dark:text-slate-200'}`}>
                            {new Date(invoice.due_date).toLocaleDateString('es-DO', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </p>
                          {invoice.status !== 'paid' && (
                            <p className={`mt-0.5 text-[9px] font-bold ${days < 0 ? 'text-red-400' : 'text-slate-400'}`}>
                              {days < 0 ? `${Math.abs(days)} días vencidos` : days === 0 ? 'Vence hoy' : `${days} días faltantes`}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 border-t border-slate-100 pt-3 dark:border-white/5">
                        {renderInvoiceActions(invoice, true)}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-[1100px] text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-black uppercase tracking-[2px] text-slate-400 dark:border-white/5 dark:bg-white/[0.02] dark:text-gray-500">
                    <th className="px-8 py-6">Factura / Emisión</th>
                    <th className="px-8 py-6">Proveedor</th>
                    <th className="px-8 py-6">Condición</th>
                    <th className="px-8 py-6">Vencimiento</th>
                    <th className="px-8 py-6 text-right">Monto Total</th>
                    <th className="px-8 py-6 text-center">Estado</th>
                    <th className="px-8 py-6 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                  {invoicesData?.data?.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-8 py-20 text-center">
                        <div className="flex flex-col items-center gap-3 opacity-50">
                          <FileText className="h-12 w-12 text-slate-300" />
                          <p className="text-xs font-bold uppercase italic text-slate-400">No se encontraron facturas con estos filtros.</p>
                        </div>
                      </td>
                    </tr>
                  ) : invoicesData?.data?.map((invoice: PurchaseInvoice) => {
                    const days = getDaysRemaining(invoice.due_date);

                    return (
                      <tr key={invoice.id} className="transition-all hover:bg-slate-50 dark:hover:bg-white/[0.01]">
                        <td className="px-8 py-6">
                          <div className="flex flex-col">
                            <span className="text-sm font-black text-slate-800 dark:text-white">#{invoice.invoice_number}</span>
                            <span className="mt-1 text-[10px] font-bold uppercase text-slate-400">
                              {new Date(invoice.invoice_date).toLocaleDateString('es-DO', { day: '2-digit', month: 'short', year: 'numeric' })}
                            </span>
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <div className="flex flex-col">
                            <span className="text-xs font-black uppercase tracking-tighter text-slate-700 dark:text-gray-200">{invoice.provider?.commercial_name}</span>
                            <span className="mt-0.5 text-[9px] font-bold uppercase text-slate-400">RNC: {invoice.provider?.rnc}</span>
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 dark:bg-white/5 dark:text-slate-400">
                            {invoice.payment_terms_days === 0 ? 'Contado' : `${invoice.payment_terms_days} Días`}
                          </span>
                        </td>
                        <td className="px-8 py-6">
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <Clock className={`h-3 w-3 ${days < 0 ? 'text-red-500' : days <= 5 ? 'text-amber-500' : 'text-slate-400'}`} />
                              <span className={`text-xs font-black ${days < 0 ? 'text-red-500' : days <= 5 ? 'text-amber-500' : 'text-slate-700 dark:text-gray-300'}`}>
                                {new Date(invoice.due_date).toLocaleDateString('es-DO', { day: '2-digit', month: 'short', year: 'numeric' })}
                              </span>
                            </div>
                            {invoice.status !== 'paid' && (
                              <span className={`mt-1 text-[9px] font-black uppercase ${days < 0 ? 'text-red-400' : 'text-slate-400'}`}>
                                ({days < 0 ? `${Math.abs(days)} días vencidos` : days === 0 ? 'Vence hoy' : `${days} días faltantes`})
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-8 py-6 text-right">
                          <span className="text-sm font-black text-slate-800 dark:text-white">
                            RD$ {Number(invoice.total_amount).toLocaleString('es-DO', { minimumFractionDigits: 2 })}
                          </span>
                        </td>
                        <td className="px-8 py-6 text-center">
                          <span className={`rounded-xl border border-transparent px-3 py-1.5 text-[9px] font-black uppercase tracking-widest ${getStatusColor(invoice.status, invoice.due_date)}`}>
                            {getStatusLabel(invoice.status, invoice.due_date)}
                          </span>
                        </td>
                        <td className="px-8 py-6 text-right">{renderInvoiceActions(invoice)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {lastPage > 1 && !isError && (
          <div className="flex flex-col gap-3 border-t border-slate-100 p-3 dark:border-white/5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-center text-xs text-slate-500 dark:text-slate-400 sm:text-left">
              Página {currentPage} de {lastPage}
              {invoicesData?.total ? ` · ${invoicesData.total} facturas` : ''}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage(Math.max(1, currentPage - 1))}
                disabled={currentPage <= 1}
                className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5 sm:flex-none"
              >
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </button>
              <button
                type="button"
                onClick={() => setPage(Math.min(lastPage, currentPage + 1))}
                disabled={currentPage >= lastPage}
                className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5 sm:flex-none"
              >
                Siguiente
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL DE ELIMINACIÓN */}
      <AnimatePresence>
        {invoiceToDelete && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setInvoiceToDelete(null)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white dark:bg-[#0B0F1A] w-full max-w-sm rounded-[32px] p-8 relative z-10 border border-slate-200 dark:border-white/10 shadow-2xl">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-6">
                  <AlertCircle className="w-8 h-8 text-red-500" />
                </div>
                <h3 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tighter">¿Eliminar Factura?</h3>
                <p className="text-xs font-bold text-slate-400 mt-3 leading-relaxed">
                  Esta acción revertirá el stock de los productos ingresados y eliminará el registro contable permanentemente.
                </p>
                <div className="grid grid-cols-2 gap-4 w-full mt-8">
                  <button onClick={() => setInvoiceToDelete(null)} className="px-6 py-4 bg-slate-50 dark:bg-white/5 rounded-2xl font-black text-[10px] uppercase text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 transition-all">Cancelar</button>
                  <button onClick={handleDelete} className="px-6 py-4 bg-red-500 text-white rounded-2xl font-black text-[10px] uppercase shadow-lg shadow-red-500/20 hover:scale-105 active:scale-95 transition-all">Eliminar</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminPurchaseInvoices;
