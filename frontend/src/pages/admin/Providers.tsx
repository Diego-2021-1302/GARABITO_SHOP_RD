import React, { useState } from 'react';
import { 
  Search, 
  Plus, 
  Loader2,
  Edit,
  Trash2,
  Mail,
  Phone,
  User,
  CheckCircle,
  XCircle,
  MapPin,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useProviders, useDeleteProvider, useUpdateProvider } from '../../hooks/useProviders';
import SEO from '../../components/common/SEO';
import { useNotificationStore } from '../../store/useNotificationStore';
import ProviderFormModal from '../../components/admin/ProviderFormModal';
import type { Provider } from '../../types';

const AdminProviders: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProvider, setEditingProvider] = useState<Provider | null>(null);
  
  const { data: providersData, isLoading, isError, refetch } = useProviders({ search: searchTerm, page });
  const providers: Provider[] = providersData?.data || [];
  const providerCount = providersData?.total ?? providers.length;
  const currentPage = providersData?.current_page ?? page;
  const lastPage = providersData?.last_page ?? 1;
  const deleteMutation = useDeleteProvider();
  const updateMutation = useUpdateProvider();
  const addNotification = useNotificationStore(state => state.addNotification);

  const handleDelete = async (id: number) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este proveedor?')) {
      try {
        await deleteMutation.mutateAsync(id);
        addNotification('success', 'Proveedor eliminado correctamente');
        if (providers.length === 1 && page > 1) setPage(page - 1);
      } catch (error) {
        addNotification('error', 'Error al eliminar el proveedor');
      }
    }
  };

  const handleToggleStatus = async (provider: Provider) => {
    try {
      await updateMutation.mutateAsync({ 
        id: provider.id, 
        data: { is_active: !provider.is_active } 
      });
      addNotification('success', `Proveedor ${!provider.is_active ? 'activado' : 'desactivado'} correctamente`);
    } catch (error) {
      addNotification('error', 'Error al actualizar el estado');
    }
  };

  const handleEdit = (provider: Provider) => {
    setEditingProvider(provider);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <SEO title="Proveedores | Admin" />
      
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Proveedores</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-gray-400">Gestión de proveedores y contactos comerciales</p>
        </div>
        <div className="flex w-full sm:w-auto">
          <button 
            onClick={() => {
              setEditingProvider(null);
              setIsModalOpen(true);
            }}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-brand-primary/20 transition-all hover:opacity-90 sm:w-auto"
          >
            <Plus className="w-4 h-4" />
            Nuevo Proveedor
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-[#0B0F1A] border border-slate-200 dark:border-white/5 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/50 p-3 dark:border-white/5 dark:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Buscar por nombre, RNC o email..." 
              aria-label="Buscar proveedores"
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm outline-none transition focus:ring-2 focus:ring-brand-primary/20 dark:border-white/10 dark:bg-white/5 dark:text-white"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <span className="px-1 text-xs text-slate-500 dark:text-slate-400 sm:text-right">
            {providerCount} {providerCount === 1 ? 'proveedor' : 'proveedores'}
          </span>
        </div>

        {isLoading ? (
          <div className="flex justify-center p-12 sm:p-20">
            <Loader2 className="h-8 w-8 animate-spin text-brand-primary" />
          </div>
        ) : isError ? (
          <div role="alert" className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">No se pudieron cargar los proveedores.</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="min-h-11 rounded-xl bg-brand-primary/10 px-4 text-sm font-semibold text-brand-primary"
            >
              Reintentar
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4 xl:hidden">
              {providers.length === 0 ? (
                <p className="col-span-full px-3 py-10 text-center text-sm text-slate-400">
                  {searchTerm ? 'No se encontraron proveedores.' : 'No hay proveedores registrados.'}
                </p>
              ) : providers.map((provider) => (
                <article
                  key={provider.id}
                  className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0B0F1A]"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 font-bold text-brand-primary">
                      {provider.commercial_name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="break-words text-sm font-bold text-slate-800 dark:text-white">
                        {provider.commercial_name}
                      </h2>
                      <p className="mt-0.5 break-words text-xs text-slate-500 dark:text-slate-400">
                        {provider.company_name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(provider)}
                      disabled={updateMutation.isPending}
                      aria-pressed={provider.is_active}
                      className={`flex min-h-9 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold disabled:opacity-50 ${
                        provider.is_active
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                          : 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400'
                      }`}
                    >
                      {provider.is_active
                        ? <CheckCircle className="h-3.5 w-3.5" />
                        : <XCircle className="h-3.5 w-3.5" />}
                      {provider.is_active ? 'Activo' : 'Inactivo'}
                    </button>
                  </div>

                  <div className="mt-4 grid gap-3 border-t border-slate-100 pt-3 text-xs dark:border-white/5 sm:grid-cols-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">RNC</p>
                      <p className="mt-0.5 break-all font-medium text-slate-700 dark:text-slate-200">{provider.rnc}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Contacto</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                        <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="break-words">{provider.contact_person}</span>
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Correo</p>
                      <a href={`mailto:${provider.email}`} className="mt-0.5 flex min-h-8 items-center gap-1.5 break-all text-brand-primary">
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        {provider.email}
                      </a>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Teléfono</p>
                      <a href={`tel:${provider.phone}`} className="mt-0.5 flex min-h-8 items-center gap-1.5 text-slate-700 dark:text-slate-200">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        {provider.phone}
                      </a>
                    </div>
                    {provider.address && (
                      <div className="min-w-0 sm:col-span-2">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Dirección</p>
                        <p className="mt-0.5 flex items-start gap-1.5 break-words text-slate-700 dark:text-slate-200">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          {provider.address}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3 dark:border-white/5">
                    <button
                      type="button"
                      onClick={() => handleEdit(provider)}
                      className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-primary/10 px-3 text-sm font-semibold text-brand-primary transition hover:bg-brand-primary/15"
                    >
                      <Edit className="h-4 w-4" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(provider.id)}
                      disabled={deleteMutation.isPending}
                      aria-label={`Eliminar ${provider.commercial_name}`}
                      className="flex min-h-11 w-12 items-center justify-center rounded-xl text-red-500 transition hover:bg-red-500/10 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr className="text-slate-400 dark:text-gray-500 text-[11px] uppercase tracking-wider font-bold bg-slate-50 dark:bg-white/[0.02] border-b border-slate-100 dark:border-white/5">
                  <th className="px-6 py-4">Proveedor</th>
                  <th className="px-6 py-4">RNC / Email</th>
                  <th className="px-6 py-4">Contacto</th>
                  <th className="px-6 py-4 text-center">Estado</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {providers.length === 0 && (
                  <tr><td colSpan={5} className="px-6 py-12 text-center text-slate-400">{searchTerm ? 'No se encontraron proveedores.' : 'No hay proveedores registrados.'}</td></tr>
                )}
                {providers.map((provider) => (
                  <tr key={provider.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-sm">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-500 font-bold">
                          {provider.commercial_name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 dark:text-white">{provider.commercial_name}</p>
                          <p className="text-[10px] text-slate-400">{provider.company_name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-slate-600 dark:text-gray-400">RNC: {provider.rnc}</p>
                        <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Mail className="w-3 h-3" /> {provider.email}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-slate-700 dark:text-gray-300 flex items-center gap-1.5">
                          <User className="w-3 h-3" /> {provider.contact_person}
                        </p>
                        <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Phone className="w-3 h-3" /> {provider.phone}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button 
                        type="button"
                        onClick={() => handleToggleStatus(provider)}
                        disabled={updateMutation.isPending}
                        aria-pressed={provider.is_active}
                        className={`text-[10px] font-bold px-2 py-1 rounded-lg uppercase ${
                          provider.is_active 
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-500' 
                            : 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-500'
                        }`}
                      >
                        {provider.is_active ? 'Activo' : 'Inactivo'}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          type="button"
                          onClick={() => handleEdit(provider)}
                          aria-label={`Editar ${provider.commercial_name}`}
                          className="p-2 text-slate-400 hover:text-brand-primary hover:bg-brand-primary/10 rounded-lg transition-all"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button 
                          type="button"
                          onClick={() => handleDelete(provider.id)}
                          disabled={deleteMutation.isPending}
                          aria-label={`Eliminar ${provider.commercial_name}`}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
        {!isLoading && !isError && lastPage > 1 && (
          <div className="flex flex-col gap-3 border-t border-slate-100 p-3 dark:border-white/5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <p className="text-center text-xs text-slate-500 dark:text-slate-400 sm:text-left">
              Página {currentPage} de {lastPage} · {providerCount} proveedores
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

      <ProviderFormModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        provider={editingProvider}
      />
    </div>
  );
};

export default AdminProviders;
