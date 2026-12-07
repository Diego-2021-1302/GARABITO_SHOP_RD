import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  User, 
  Search, 
  ShoppingCart,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCartStore } from '../../store/useCartStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useSettings } from '../../hooks/useSettings';
import ThemeToggle from '../common/ThemeToggle';

const Navbar: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const { user, isAuthenticated } = useAuthStore();
  const { data: settings } = useSettings();
  const navigate = useNavigate();
  
  const totalItems = useCartStore((state) => state.items.reduce((acc, item) => acc + item.quantity, 0));
  const storeName = settings?.general?.storeName || 'Garabito Shop';

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const query = (e.currentTarget.elements.namedItem('search') as HTMLInputElement).value;
    if (query.trim()) {
      navigate(`/?q=${encodeURIComponent(query)}`);
    }
  };

  return (
    <nav className={`fixed top-0 z-[110] w-full border-b transition-all duration-300 ${
      isScrolled
        ? 'glass-effect py-2 shadow-glass-light dark:shadow-glass-dark'
        : 'glass-effect py-2.5 md:py-4'
    }`}>
      <div className="container-custom mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 md:gap-8">
          
          {/* LOGO & BRAND */}
          <Link to="/" className="flex items-center gap-3 shrink-0 group relative z-10">
            <motion.div 
              whileHover={{ rotate: -8, scale: 1.05 }}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-brand-primary/20 bg-brand-primary/10 transition-all group-hover:border-brand-primary/40 md:h-10 md:w-10"
            >
              <img src="/logo.png" alt={storeName} className="h-6 w-6 object-contain" />
            </motion.div>
            <div className="flex flex-col">
              <span className="font-poppins font-black text-light-text dark:text-dark-text text-lg tracking-tighter uppercase leading-none">
                {storeName.split(' ')[0]} <span className="text-brand-primary">{storeName.split(' ')[1] || 'Shop'}</span>
              </span>
              <span className="mt-1.5 hidden text-[7px] font-bold uppercase leading-none tracking-[0.4em] text-slate-400 opacity-60 dark:text-slate-500 md:block">
                Premium Store
              </span>
            </div>
          </Link>

          {/* DESKTOP SEARCH - Minimalist */}
          <form onSubmit={handleSearch} className="relative hidden max-w-lg flex-1 group lg:flex">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-brand-primary transition-colors" />
            <input 
              name="search"
              type="text" 
              placeholder="BUSCAR PRODUCTOS..."
              className="input-minimal pl-12 text-[10px] font-bold tracking-widest uppercase"
            />
          </form>

          {/* ACTIONS */}
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden md:block">
              <ThemeToggle />
            </div>

            {isAuthenticated ? (
              <div className="flex items-center gap-2 sm:gap-3">
                <Link
                  to="/carrito"
                  className="relative hidden rounded-2xl p-3 text-slate-500 transition-all hover:bg-slate-100 hover:text-brand-primary dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-dark-text md:block"
                >
                  <ShoppingCart className="w-5 h-5" />
                  <AnimatePresence>
                    {totalItems > 0 && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute top-2 right-2 bg-brand-primary text-white text-[8px] font-black min-w-[18px] h-[18px] rounded-full flex items-center justify-center ring-2 ring-white dark:ring-dark-bg"
                      >
                        {totalItems}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Link>

                <div className="mx-1 hidden h-6 w-px bg-slate-200 dark:bg-white/10 sm:block" />

                <Link 
                  to={['admin', 'driver', 'vendor'].includes(user?.role || '') ? "/admin" : "/cuenta"}
                  className="hidden sm:flex items-center gap-3 p-1 rounded-2xl hover:bg-slate-100 dark:hover:bg-white/5 transition-all group"
                >
                  <div className="w-9 h-9 rounded-xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center overflow-hidden shrink-0">
                    {user?.avatar ? (
                      <img src={user.avatar} className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-4 h-4 text-brand-primary" />
                    )}
                  </div>
                </Link>
              </div>
            ) : (
              <button
                onClick={() => navigate('/login')}
                className="btn-primary hidden px-5 py-2.5 md:flex"
              >
                Ingresar
              </button>
            )}
            
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
