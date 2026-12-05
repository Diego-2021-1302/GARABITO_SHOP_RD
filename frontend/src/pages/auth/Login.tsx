import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  LogIn
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useNotificationStore } from '../../store/useNotificationStore';
import SEO from '../../components/common/SEO';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, isLoading } = useAuthStore();
  const addNotification = useNotificationStore((state) => state.addNotification);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(email, password);
      
      const user = useAuthStore.getState().user;
      addNotification('success', '¡Bienvenido de nuevo!');
      
      if (user?.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (error: any) {
      addNotification('error', error.response?.data?.message || 'Error al iniciar sesión');
    }
  };

  return (
    <div className="login-page relative isolate flex h-screen h-[100dvh] min-h-0 items-center justify-center overflow-hidden bg-[#040711] px-3 font-poppins text-white sm:px-6">
      <SEO title="Iniciar Sesión | Garabito Shop RD" description="Accede a tu cuenta en la tienda de tecnología elite de RD." />

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 top-[18%] h-96 w-96 rounded-full bg-blue-600/15 blur-[120px]" />
        <div className="absolute -right-32 bottom-[-8rem] h-[28rem] w-[28rem] rounded-full bg-cyan-400/10 blur-[130px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="login-panel relative z-10 w-full max-w-[400px]"
      >
        <div className="login-card relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-slate-950/45 px-5 py-5 shadow-[0_30px_100px_-35px_rgba(37,99,235,0.45)] backdrop-blur-2xl sm:rounded-[2.25rem] sm:px-10 sm:py-10">
          <div className="absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/80 to-transparent" />

          <header className="login-header mb-6 flex flex-col items-center text-center sm:mb-9">
            <div className="login-logo mb-4 flex h-16 w-16 items-center justify-center rounded-[1.25rem] border border-cyan-300/20 bg-white/[0.04] p-2 shadow-[0_0_35px_-12px_rgba(32,217,245,0.4)] sm:mb-5 sm:h-[76px] sm:w-[76px] sm:rounded-[1.4rem]">
              <img src="/logo.png" alt="Garabito Shop RD" className="h-full w-full object-contain" />
            </div>
            <p className="login-brand mb-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-cyan-300/80">
              Garabito Shop RD
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[1.75rem]">
              Bienvenido
            </h1>
            <p className="login-description mt-2 text-sm text-slate-400">
              Inicia sesión para continuar.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="login-form space-y-4 sm:space-y-5">
            <div className="space-y-1.5 sm:space-y-2">
              <label htmlFor="login-email" className="ml-1 text-xs font-medium text-slate-300">
                Correo electrónico
              </label>
              <div className="group relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-cyan-300" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  className="login-control block h-11 w-full rounded-xl border border-white/10 bg-white/[0.045] pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-300/60 focus:bg-white/[0.07] focus:ring-4 focus:ring-cyan-300/10 sm:h-12"
                  placeholder="tu@correo.com"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5 sm:space-y-2">
              <div className="ml-1 flex items-center justify-between gap-2 sm:gap-3">
                <label htmlFor="login-password" className="text-xs font-medium text-slate-300">
                  Contraseña
                </label>
                <Link
                  to="/forgot-password"
                  className="whitespace-nowrap text-[10px] font-medium text-cyan-300 transition-colors hover:text-white sm:text-xs"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
              <div className="group relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-cyan-300" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="login-control block h-11 w-full rounded-xl border border-white/10 bg-white/[0.045] pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-300/60 focus:bg-white/[0.07] focus:ring-4 focus:ring-cyan-300/10 sm:h-12"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-500 transition-colors hover:text-cyan-200"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="login-control mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-primary to-blue-500 px-4 text-sm font-semibold text-white shadow-lg shadow-brand-primary/25 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:h-12"
            >
              {isLoading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <>
                  Iniciar sesión <LogIn size={17} />
                </>
              )}
            </button>
          </form>

          <div className="login-footer mt-6 border-t border-white/10 pt-5 text-center sm:mt-7 sm:pt-6">
            <p className="text-sm text-slate-400">
              ¿No tienes cuenta?{' '}
              <Link to="/registro" className="font-semibold text-cyan-300 transition-colors hover:text-white">
                Regístrate
              </Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
