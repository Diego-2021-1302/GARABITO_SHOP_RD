import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingCart, User } from 'lucide-react';
import { useCartStore } from '../../store/useCartStore';
import { useAuthStore } from '../../store/useAuthStore';

const BottomNav: React.FC = () => {
  const location = useLocation();
  const { isAuthenticated, user } = useAuthStore();
  const totalItems = useCartStore((state) => state.items.reduce((acc, item) => acc + item.quantity, 0));

  const navItems = [
    { icon: <Home size={19} />, label: 'Inicio', path: '/' },
    { icon: <LayoutGrid size={19} />, label: 'Categorías', path: '/#categories' },
    { icon: <ShoppingCart size={19} />, label: 'Carrito', path: '/carrito', count: totalItems },
    {
      icon: <User size={19} />,
      label: 'Cuenta',
      path: isAuthenticated
        ? (['admin', 'driver', 'vendor'].includes(user?.role || '') ? '/admin' : '/cuenta')
        : '/login',
    },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-[100] border-t border-light-border bg-light-surface/95 px-5 pt-2 backdrop-blur-xl dark:border-white/10 dark:bg-dark-bg/95 [padding-bottom:calc(0.5rem+env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-lg items-center justify-between">
        {navItems.map((item) => {
          const itemPath = item.path.split('#')[0];
          const isActive = itemPath === '/'
            ? (item.path === '/' && !location.hash) || (item.path === '/#categories' && location.hash === '#categories')
            : location.pathname === itemPath;
          
          return (
            <Link
              key={item.label}
              to={item.path}
              className="flex min-w-[56px] flex-col items-center gap-1 py-1 text-slate-500 transition-colors hover:text-brand-primary dark:text-slate-400"
              aria-current={isActive ? 'page' : undefined}
            >
              <span className={`relative rounded-xl p-1.5 ${isActive ? 'text-brand-primary' : ''}`}>
                {item.icon}
                {item.count !== undefined && item.count > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-primary px-1 text-[9px] font-bold text-white">
                    {item.count > 9 ? '9+' : item.count}
                  </span>
                )}
              </span>
              <span className={`text-[10px] ${isActive ? 'font-semibold text-brand-primary' : 'font-medium'}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
