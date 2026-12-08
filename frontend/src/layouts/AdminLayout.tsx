import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  Users, 
  Settings, 
  Menu, 
  X, 
  LogOut,
  MoreHorizontal,
  Tag,
  Truck,
  Boxes,
  FileText,
  ChevronRight,
  Briefcase,
  ClipboardList,
  Award,
  Wallet,
  MessageSquare,
  Bell
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useSettings } from '../hooks/useSettings';
import { motion, AnimatePresence } from 'framer-motion';
import ThemeToggle from '../components/common/ThemeToggle';
import { useUnreadMessageCount } from '../hooks/useUnreadMessageCount';

const AdminLayout: React.FC = () => {
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 1024);
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.innerWidth >= 1024);
  const { logout, user } = useAuthStore();
  const { data: settings } = useSettings();
  const location = useLocation();
  const navigate = useNavigate();
  const { data: unreadMessageCount = 0 } = useUnreadMessageCount();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const storeName = settings?.general?.storeName || 'Garabito Shop';

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      setIsSidebarOpen(!mobile);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isMobile) setIsSidebarOpen(false);
  }, [location.pathname, isMobile]);

  const hasPermission = (permissionId: string) => {
    if (!user) return false;
    // Si no hay permisos definidos (usuario antiguo o super admin), tiene acceso total
    if (!user.permissions || user.permissions.length === 0) return true;
    return user.permissions.includes(permissionId);
  };

  // Menú organizado por secciones
  const menuGroups = [
    {
      title: 'Principal',
      items: [
        { name: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" />, path: '/admin', permission: 'dashboard' },
        { name: 'Mensajería', icon: <MessageSquare className="w-5 h-5" />, path: '/admin/mensajeria', permission: 'messaging' },
      ].filter(item => hasPermission(item.permission))
    },
    {
      title: 'Administración del Sitio',
      items: [
        { name: 'Productos', icon: <Package className="w-5 h-5" />, path: '/admin/productos', permission: 'products' },
        { name: 'Categorías', icon: <Tag className="w-5 h-5" />, path: '/admin/categorias', permission: 'products' },
        { name: 'Marcas', icon: <Award className="w-5 h-5" />, path: '/admin/marcas', permission: 'products' },
        { name: 'Inventario', icon: <Boxes className="w-5 h-5" />, path: '/admin/inventario', permission: 'inventory' },
        { name: 'Proveedores', icon: <Briefcase className="w-5 h-5" />, path: '/admin/proveedores', permission: 'inventory' },
        { name: 'Compras', icon: <ClipboardList className="w-5 h-5" />, path: '/admin/compras', permission: 'inventory' },
        { name: 'Usuarios', icon: <Users className="w-5 h-5" />, path: '/admin/usuarios', permission: 'settings' },
        { name: 'Configuración', icon: <Settings className="w-5 h-5" />, path: '/admin/configuracion', permission: 'settings' },
      ].filter(item => hasPermission(item.permission))
    },
    {
      title: 'Ventas y Clientes',
      items: [
        { name: 'Pedidos', icon: <ShoppingCart className="w-5 h-5" />, path: '/admin/pedidos', permission: 'orders' },
        { name: 'Clientes', icon: <Users className="w-5 h-5" />, path: '/admin/clientes', permission: 'customers' },
        { name: 'Envíos', icon: <Truck className="w-5 h-5" />, path: '/admin/envios', permission: 'shipments' },
      ].filter(item => hasPermission(item.permission))
    }
  ].filter(group => group.items.length > 0);

  const quickNavOrder = ['Dashboard', 'Pedidos', 'Productos', 'Inventario'];
  const quickNavItems = menuGroups
    .flatMap(group => group.items)
    .filter(item => quickNavOrder.includes(item.name))
    .sort((a, b) => quickNavOrder.indexOf(a.name) - quickNavOrder.indexOf(b.name))
    .slice(0, 3);

  // Redirección automática a la primera función habilitada si no tiene permiso de Dashboard
  useEffect(() => {
    if (location.pathname === '/admin' && !hasPermission('dashboard')) {
      const firstAvailableItem = menuGroups.flatMap(group => group.items)[0];
      if (firstAvailableItem && firstAvailableItem.path !== '/admin') {
        navigate(firstAvailableItem.path, { replace: true });
      }
    }
  }, [location.pathname, user, navigate]);

  const currentPage = menuGroups
    .flatMap(group => group.items)
    .find(item => 
      location.pathname === item.path || (item.path !== '/admin' && location.pathname.startsWith(item.path))
    )?.name || 'Admin';

  const BrandLogo = ({ size = 'small' }: { size?: 'small' | 'large' }) => (
    <div className="flex items-center gap-3 group">
      <img 
        src="/logo.png" 
        alt={storeName} 
        className={`${size === 'large' ? 'w-10 h-10' : 'w-8 h-8'} object-contain transition-transform group-hover:scale-110`} 
      />
      <span className={`${size === 'large' ? 'text-xl' : 'text-base'} font-black tracking-tighter uppercase text-light-text dark:text-dark-text`}>
        {storeName.split(' ')[0]} <span className="text-brand-primary">{storeName.split(' ')[1] || ''}</span>
      </span>
    </div>
  );

  return (
    <div className="flex h-screen bg-light-bg dark:bg-dark-bg overflow-hidden font-poppins transition-colors duration-500">
      <AnimatePresence>
        {isMobile && isSidebarOpen && (
          <motion.button
            type="button"
            aria-label="Cerrar menú de administración"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 z-[60] bg-slate-950/50"
          />
        )}
      </AnimatePresence>

      <motion.aside 
        initial={false}
        animate={{
          width: isMobile ? 280 : isSidebarOpen ? 280 : 0,
          x: isMobile && !isSidebarOpen ? -280 : 0,
        }}
        transition={{
          width: { type: 'tween', duration: isMobile ? 0.22 : 0.18, ease: 'easeOut' },
          x: { type: 'tween', duration: 0.22, ease: 'easeOut' },
        }}
        className={`glass-effect transition-none flex h-full flex-col overflow-hidden border-r ${
          isMobile
            ? 'fixed inset-y-0 left-0 z-[70] w-[280px] pb-[calc(4.5rem+env(safe-area-inset-bottom))]'
            : 'relative z-50'
        }`}
      >
        <div className="p-6 flex items-center justify-between shrink-0 border-b border-light-border dark:border-white/5 h-20">
          <Link to="/admin">
             <BrandLogo />
          </Link>
          <button className="lg:hidden p-2 text-slate-400 hover:text-brand-primary" onClick={() => setIsSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-4 py-6 overflow-y-auto custom-scrollbar space-y-8">
          {menuGroups.map((group) => {
            const visibleItems = isMobile
              ? group.items.filter(item => !quickNavItems.some(quickItem => quickItem.path === item.path))
              : group.items;

            if (visibleItems.length === 0) return null;

            return (
              <div key={group.title}>
                <h3 className="mb-4 px-4 text-[9px] font-black uppercase tracking-[0.3em] text-slate-400">
                  {group.title}
                </h3>
                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const isActive = location.pathname === item.path || (item.path !== '/admin' && location.pathname.startsWith(item.path));
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => isMobile && setIsSidebarOpen(false)}
                        className={`group flex items-center gap-3 rounded-xl px-4 py-3 transition-all ${
                          isActive
                            ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20'
                            : 'text-slate-500 hover:bg-light-surface dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white'
                        }`}
                      >
                        <div className="shrink-0">{item.icon}</div>
                        <span className="text-xs font-bold tracking-wide">{item.name}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-4 border-t border-light-border dark:border-white/5">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all"
          >
            <LogOut className="w-5 h-5" />
            <span className="text-xs font-bold">Salir del Panel</span>
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <header className="glass-effect z-40 flex h-16 shrink-0 items-center justify-between border-b px-4 sm:h-20 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <button 
              aria-label={isSidebarOpen ? 'Contraer menú' : 'Expandir menú'}
              className="hidden rounded-xl bg-light-surface p-2.5 text-slate-500 transition-all hover:text-brand-primary dark:bg-white/5 lg:block"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            >
              <Menu className="w-5 h-5" />
            </button>
            
            <AnimatePresence mode="wait">
              {!isSidebarOpen && !isMobile && (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                >
                  <BrandLogo size="large" />
                </motion.div>
              )}
            </AnimatePresence>
            <h1 className="truncate text-sm font-bold text-light-text dark:text-dark-text lg:hidden">
              {currentPage}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/admin/mensajeria"
              aria-label={unreadMessageCount > 0 ? `${unreadMessageCount} mensajes sin leer` : 'Mensajería'}
              className="relative rounded-xl p-2 text-slate-500 transition-colors hover:text-brand-primary dark:text-slate-400"
            >
              <Bell className="h-5 w-5" />
              {unreadMessageCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-black text-white">
                  {unreadMessageCount > 9 ? '9+' : unreadMessageCount}
                </span>
              )}
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 pb-24 custom-scrollbar sm:p-6 lg:p-8 lg:pb-8">
          <AnimatePresence mode="wait">
             <motion.div
               key={location.pathname}
               initial={{ opacity: 0, y: 10 }}
               animate={{ opacity: 1, y: 0 }}
               exit={{ opacity: 0, y: -10 }}
               transition={{ duration: 0.3 }}
             >
                <Outlet />
             </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-[80] border-t border-light-border bg-light-surface/95 px-3 pt-2 backdrop-blur-xl dark:border-white/10 dark:bg-dark-bg/95 lg:hidden [padding-bottom:calc(0.5rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-lg items-center justify-around">
          {quickNavItems.map((item) => {
            const active = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex min-w-[64px] flex-col items-center gap-1 py-1 text-[10px] ${
                  active ? 'font-semibold text-brand-primary' : 'font-medium text-slate-500 dark:text-slate-400'
                }`}
              >
                <span className="relative">{item.icon}</span>
                {item.name}
              </Link>
            );
          })}
          <button
            type="button"
            aria-label="Abrir más opciones de administración"
            onClick={() => setIsSidebarOpen(true)}
            className="flex min-w-[64px] flex-col items-center gap-1 py-1 text-[10px] font-medium text-slate-500 dark:text-slate-400"
          >
            <MoreHorizontal size={20} />
            Más
          </button>
        </div>
      </nav>
    </div>
  );
};

export default AdminLayout;
