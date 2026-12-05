import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useProducts } from '../hooks/useProducts';
import { useCategories } from '../hooks/useCategories';
import { useBrands } from '../hooks/useBrands';
import SEO from '../components/common/SEO';
import ProductCard from '../components/common/ProductCard';

const Home: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('categoria') || 'Todos');
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState('price_asc');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const { data: products, isLoading } = useProducts({
    category: selectedCategory === 'Todos' ? undefined : selectedCategory,
    search: searchParams.get('q') || undefined,
    sort: sortBy,
    brand: selectedBrands.length > 0 ? selectedBrands : undefined,
  });
  const { data: categoriesData } = useCategories();
  const { data: brandsData } = useBrands();

  const categories = useMemo(
    () => (Array.isArray(categoriesData) ? categoriesData : []),
    [categoriesData],
  );
  const brands = useMemo(
    () => (Array.isArray(brandsData) ? brandsData : (brandsData as any)?.data || []),
    [brandsData],
  );
  const activeFilters = selectedBrands.length + (selectedCategory !== 'Todos' ? 1 : 0);

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextParams = new URLSearchParams(searchParams);
    if (search.trim()) nextParams.set('q', search.trim());
    else nextParams.delete('q');
    setSearchParams(nextParams, { replace: true });
  };

  const selectCategory = (category: string) => {
    setSelectedCategory(category);
    const nextParams = new URLSearchParams(searchParams);
    if (category === 'Todos') nextParams.delete('categoria');
    else nextParams.set('categoria', category);
    setSearchParams(nextParams, { replace: true });
  };

  const clearFilters = () => {
    setSelectedCategory('Todos');
    setSelectedBrands([]);
    setSortBy('price_asc');
    setSearch('');
    setSearchParams({}, { replace: true });
    setIsFilterOpen(false);
  };

  return (
    <div className="min-h-screen bg-light-bg text-light-text transition-colors dark:bg-dark-bg dark:text-dark-text">
      <SEO title="Tienda" description="Explora tecnología y accesorios en Garabito Shop RD." />

      <div className="mx-auto max-w-7xl px-4 pb-28 pt-3 sm:px-6 md:pb-16 md:pt-8">
        <section className="mb-6">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <p className="mb-1 text-[11px] font-semibold tracking-wide text-brand-primary">SANTO DOMINGO, RD</p>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Explora la tienda</h1>
            </div>
            <button
              type="button"
              onClick={() => setIsFilterOpen(true)}
              className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-light-border bg-light-surface text-light-text transition-colors hover:border-brand-primary dark:border-white/10 dark:bg-white/5 dark:text-white"
              aria-label="Abrir filtros"
            >
              <SlidersHorizontal size={18} />
              {activeFilters > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-bold text-white">
                  {activeFilters}
                </span>
              )}
            </button>
          </div>

          <form onSubmit={submitSearch} role="search" className="relative">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar productos"
              aria-label="Buscar productos"
              className="h-12 w-full rounded-2xl border border-light-border bg-light-surface pl-11 pr-12 text-sm outline-none transition focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  const nextParams = new URLSearchParams(searchParams);
                  nextParams.delete('q');
                  setSearchParams(nextParams, { replace: true });
                }}
                aria-label="Borrar búsqueda"
                className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X size={16} />
              </button>
            )}
          </form>
        </section>

        <section id="categories" className="mb-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Categorías</h2>
            <ChevronDown size={16} className="rotate-[-90deg] text-slate-400" />
          </div>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0">
            {['Todos', ...categories.map((category: any) => category.name).filter(Boolean)].map((category) => (
              <button
                type="button"
                key={category}
                onClick={() => selectCategory(category)}
                className={`shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
                  selectedCategory === category
                    ? 'border-brand-primary bg-brand-primary text-white'
                    : 'border-light-border bg-light-surface text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </section>

        <section id="catalog">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight">
              {selectedCategory === 'Todos' ? 'Productos' : selectedCategory}
            </h2>
            {activeFilters > 0 && (
              <button type="button" onClick={clearFilters} className="text-xs font-medium text-brand-primary">
                Limpiar
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 gap-3 min-[375px]:grid-cols-2 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="aspect-[0.76] animate-pulse rounded-2xl bg-slate-200/70 dark:bg-white/5" />
              ))}
            </div>
          ) : products?.length ? (
            <div className="grid grid-cols-1 items-stretch gap-3 min-[375px]:grid-cols-2 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              <AnimatePresence mode="popLayout">
                {products.map((product: any) => (
                  <motion.div
                    key={product.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="min-w-0"
                  >
                    <ProductCard product={product} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-light-border py-16 text-center dark:border-white/10">
              <p className="font-semibold">No encontramos productos</p>
              <p className="mt-1 text-sm text-slate-500">Prueba otra búsqueda o categoría.</p>
              {(activeFilters > 0 || searchParams.has('q')) && (
                <button type="button" onClick={clearFilters} className="mt-4 text-sm font-semibold text-brand-primary">
                  Ver toda la tienda
                </button>
              )}
            </div>
          )}
        </section>
      </div>

      <AnimatePresence>
        {isFilterOpen && (
          <div className="fixed inset-0 z-[160] flex items-end justify-center sm:items-center">
            <motion.button
              type="button"
              aria-label="Cerrar filtros"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFilterOpen(false)}
              className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            />
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="filter-title"
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 32 }}
              className="relative max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl bg-light-surface p-5 dark:bg-[#111827] sm:max-w-lg sm:rounded-3xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <h2 id="filter-title" className="text-lg font-bold">Filtros</h2>
                <button
                  type="button"
                  onClick={() => setIsFilterOpen(false)}
                  aria-label="Cerrar filtros"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-white/10"
                >
                  <X size={18} />
                </button>
              </div>

              <label htmlFor="sort-products" className="mb-2 block text-sm font-medium">Ordenar por</label>
              <select
                id="sort-products"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="mb-6 h-12 w-full rounded-xl border border-light-border bg-transparent px-3 text-sm dark:border-white/10 dark:text-white"
              >
                <option value="price_asc">Precio: menor a mayor</option>
                <option value="price_desc">Precio: mayor a menor</option>
                <option value="newest">Más recientes</option>
              </select>

              {brands.length > 0 && (
                <>
                  <h3 className="mb-3 text-sm font-medium">Marcas</h3>
                  <div className="mb-6 flex flex-wrap gap-2">
                    {brands.map((brand: any) => {
                      const selected = selectedBrands.includes(brand.name);
                      return (
                        <button
                          key={brand.id}
                          type="button"
                          onClick={() => setSelectedBrands((current) => (
                            selected ? current.filter((name) => name !== brand.name) : [...current, brand.name]
                          ))}
                          className={`flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs ${
                            selected
                              ? 'border-brand-primary bg-brand-primary/10 text-brand-primary'
                              : 'border-light-border dark:border-white/10'
                          }`}
                        >
                          {selected && <Check size={13} />}
                          {brand.name}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              <button
                type="button"
                onClick={() => setIsFilterOpen(false)}
                className="h-12 w-full rounded-xl bg-brand-primary text-sm font-semibold text-white"
              >
                Ver productos
              </button>
            </motion.section>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Home;
