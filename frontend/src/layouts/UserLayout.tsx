import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  ShoppingBag, 
  MapPin, 
  Heart, 
  Settings, 
  LogOut,
  LayoutDashboard,
  Menu,
  X,
  Home,
  MessageSquare,
  UserRound,
  Bell
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { motion, AnimatePresence } from 'framer-motion';
import ThemeToggle from '../components/common/ThemeToggle';
import { useUnreadMessageCount } from '../hooks/useUnreadMessageCount';

const UserLayout: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 1024);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
  const logout = useAuthStore((state) => state.logout);
  const location = useLocation();
  const navigate = useNavigate();
  const { data: unreadMessageCount = 0 } = useUnreadMessageCount();

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (!mobile) setIsSidebarOpen(true);
      else setIsSidebarOpen(false);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isMobile) setIsSidebarOpen(false);
  }, [location.pathname, isMobile]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuGroups = [
    {
      title: 'Navegación',
      items: [
        { name: 'Tienda', icon: <Home className="w-4 h-4" />, path: '/' },
        { name: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" />, path: '/cuenta' },
      ]
    },
    {
      title: 'Mi Actividad',
      items: [
        { name: 'Pedidos', icon: <ShoppingBag className="w-4 h-4" />, path: '/cuenta/pedidos' },
        { name: 'Favoritos', icon: <Heart className="w-4 h-4" />, path: '/cuenta/favoritos' },
        { name: 'Mensajes', icon: <MessageSquare className="w-4 h-4" />, path: '/cuenta/chat' },
      ]
    },
    {
      title: 'Cuenta',
      items: [
        { name: 'Direcciones', icon: <MapPin className="w-4 h-4" />, path: '/cuenta/direcciones' },
        { name: 'Ajustes', icon: <Settings className="w-4 h-4" />, path: '/cuenta/configuracion' },
      ]
    }
  ];

  const currentPage = menuGroups
    .flatMap(group => group.items)
    .find(item => location.pathname === item.path || (
      item.path !== '/' && item.path !== '/cuenta' && location.pathname.startsWith(`${item.path}/`)
    ))?.name || 'Cuenta';

  return (
    <div className="flex h-screen bg-light-bg dark:bg-dark-bg overflow-hidden font-poppins transition-colors duration-500">
      
      {/* Mobile Overlay */}
      <AnimatePresence>
        {isMobile && isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60]"
          />
        )}
      </AnimatePresence>

      {/* Sidebar - Glassmorphism */}
      <motion.aside 
        initial={false}
        animate={{
          x: isSidebarOpen ? 0 : isMobile ? -300 : -280,
          width: 280
        }}
        className="fixed lg:relative z-[70] glass-effect border-r flex flex-col h-full overflow-hidden"
      >
        <div className="p-8 flex items-center justify-between shrink-0 h-24 border-b border-light-border dark:border-white/5">
          <Link to="/" className="flex items-center gap-3">
             <div className="w-10 h-10 bg-brand-primary rounded-xl flex items-center justify-center shadow-lg shadow-brand-primary/20">
                <img src="/logo.png" alt="Logo" className="w-6 h-6 object-contain" />
             </div>
             <span className="text-sm font-black tracking-tighter uppercase text-light-text dark:text-dark-text">
               GARABITO <span className="text-brand-primary">SHOP</span>
             </span>
          </Link>
          <button className="lg:hidden p-2 text-slate-400" onClick={() => setIsSidebarOpen(false)}>
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 px-4 py-8 overflow-y-auto custom-scrollbar space-y-8">
          {menuGroups.map((group) => {
            const visibleItems = isMobile
              ? group.items.filter(item => !['Tienda', 'Dashboard', 'Pedidos', 'Favoritos'].includes(item.name))
              : group.items;

            if (visibleItems.length === 0) return null;

            return (
              <div key={group.title}>
                <h3 className="mb-4 px-5 text-[9px] font-black uppercase tracking-[0.3em] text-slate-400">
                  {group.title}
                </h3>
                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => isMobile && setIsSidebarOpen(false)}
                        className={`relative flex items-center gap-3 rounded-xl px-5 py-3 transition-all ${
                          isActive
                            ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20'
                            : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white'
                        }`}
                      >
                        {item.icon}
                        <span className="text-xs font-bold tracking-wide">{item.name}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {!isMobile && (
          <div className="border-t border-light-border p-6 dark:border-white/5">
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-5 py-3.5 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all font-bold text-xs uppercase tracking-widest"
            >
              <LogOut className="w-4 h-4" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        )}
      </motion.aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">

        <header className="glass-effect z-40 flex h-16 shrink-0 items-center justify-between border-b px-4 sm:h-20 sm:px-6 lg:h-24 lg:px-10">
          <div className="flex min-w-0 items-center gap-3 sm:gap-6">
            <button 
              aria-label={isSidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
              className="p-3 bg-light-surface dark:bg-white/5 rounded-2xl text-slate-500 hover:text-brand-primary transition-all"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="truncate text-sm font-bold text-light-text dark:text-dark-text sm:text-base lg:text-xl lg:font-black lg:uppercase lg:tracking-tighter">
               {currentPage}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/cuenta/chat"
              aria-label={unreadMessageCount > 0 ? `${unreadMessageCount} mensajes sin leer` : 'Mensajes'}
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

        <main className="relative flex-1 overflow-y-auto p-4 pb-24 custom-scrollbar sm:p-6 lg:p-10 lg:pb-10">
          <AnimatePresence mode="wait">
             <motion.div
               key={location.pathname}
               initial={{ opacity: 0, y: 10 }}
               animate={{ opacity: 1, y: 0 }}
               exit={{ opacity: 0, y: -10 }}
               transition={{ duration: 0.3 }}
               className="max-w-6xl mx-auto"
             >
                <Outlet />
             </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-[80] border-t border-light-border bg-light-surface/95 px-3 pt-2 backdrop-blur-xl dark:border-white/10 dark:bg-dark-bg/95 lg:hidden [padding-bottom:calc(0.5rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          {[
            { label: 'Tienda', path: '/', icon: <Home size={19} /> },
            { label: 'Pedidos', path: '/cuenta/pedidos', icon: <ShoppingBag size={19} /> },
            { label: 'Favoritos', path: '/cuenta/favoritos', icon: <Heart size={19} /> },
            { label: 'Cuenta', path: '/cuenta', icon: <UserRound size={19} /> },
          ].map((item) => {
            const active = item.path === '/'
              ? location.pathname === '/'
              : item.path === '/cuenta'
                ? location.pathname === item.path || location.pathname.startsWith('/cuenta/direcciones')
                : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);

            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center gap-1 py-1 text-[10px] ${
                  active ? 'font-semibold text-brand-primary' : 'font-medium text-slate-500 dark:text-slate-400'
                }`}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            onClick={handleLogout}
            className="flex flex-1 flex-col items-center gap-1 py-1 text-[10px] font-medium text-red-500"
          >
            <LogOut size={19} />
            Salir
          </button>
        </div>
      </nav>
    </div>
  );
};

export default UserLayout;
