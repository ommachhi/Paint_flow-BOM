import { type ReactNode, useState } from 'react';
import { Menu, Paintbrush, MoonStar, SunMedium } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils/cn';

const navigation = [
  { to: '/', label: 'Dashboard' },
  { to: '/products', label: 'Products' },
  { to: '/billing', label: 'Billing' },
  { to: '/inventory', label: 'Inventory' },
  { to: '/reports', label: 'Reports' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/scanner/demo', label: 'Scanner' },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const darkMode = useAppStore((state) => state.darkMode);
  const toggleTheme = useAppStore((state) => state.toggleTheme);
  const location = useLocation();

  return (
    <div className="flex min-h-screen text-text-primary">
      <aside className={cn('fixed inset-y-0 left-0 z-40 w-72 border-r border-border/70 bg-background/90 p-5 backdrop-blur-xl transition-transform duration-300 lg:translate-x-0', mobileOpen ? 'translate-x-0' : '-translate-x-full')}>
        <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-surface/80 p-4 shadow-glow">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-white">
            <Paintbrush className="h-5 w-5" />
          </div>
          <div>
            <p className="font-heading text-lg font-bold leading-none">PaintFlow AI</p>
            <p className="text-xs text-text-muted">Paint billing and inventory</p>
          </div>
        </div>

        <nav className="mt-8 space-y-2">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-300',
                  isActive ? 'bg-gradient-to-r from-primary to-accent text-white shadow-glow' : 'text-text-muted hover:bg-white/8 hover:text-text-primary',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-8 rounded-2xl border border-border/70 bg-surface/80 p-4">
          <p className="text-sm font-medium text-text-primary">Theme</p>
          <p className="mt-1 text-xs text-text-muted">Dark mode is optimized for shop-floor usage.</p>
          <Button variant="secondary" className="mt-4 w-full justify-between" onClick={toggleTheme}>
            {darkMode ? (
              <>
                <MoonStar className="h-4 w-4" /> Dark
              </>
            ) : (
              <>
                <SunMedium className="h-4 w-4" /> Light
              </>
            )}
          </Button>
        </div>
      </aside>

      {mobileOpen ? <button type="button" aria-label="Close sidebar" className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setMobileOpen(false)} /> : null}

      <div className="flex min-h-screen w-full flex-1 flex-col lg:pl-72">
        <header className="sticky top-0 z-20 border-b border-border/70 bg-background/80 backdrop-blur-xl">
          <div className="flex items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <Button variant="ghost" className="lg:hidden" onClick={() => setMobileOpen(true)}>
                <Menu className="h-5 w-5" />
              </Button>
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-text-muted">PaintFlow AI</p>
                <h1 className="font-heading text-xl font-semibold capitalize text-text-primary">
                  {location.pathname === '/' ? 'Dashboard' : location.pathname.replace('/', '')}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/scanner/demo">
                <Button variant="secondary">Quick Scanner</Button>
              </Link>
              <Button variant="secondary" onClick={toggleTheme}>
                {darkMode ? <MoonStar className="h-4 w-4" /> : <SunMedium className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
