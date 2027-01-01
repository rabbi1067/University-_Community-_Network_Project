import { Link, useLocation } from 'react-router-dom';
import { Compass, Calendar, Heart, Home, Moon, Sun, User } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { useTheme } from '../../contexts/ThemeContext';

const NAV_LINKS = [
  { label: 'Services', href: '/#services' },
  { label: 'Associations', href: '/explore' },
  { label: 'Activities', href: '/#activities' },
  { label: 'Campaigns', href: '/#campaigns' },
  { label: 'Blood', href: '/#blood' },
  { label: 'Notices', href: '/#notices' },
  { label: 'Blog', href: '/#memories' },
];

export function PublicNavbar() {
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--surface)] backdrop-blur-xl">
        <div className="max-w-[1240px] mx-auto px-4 h-16 flex items-center gap-4">
          <BrandLogo to="/" full />
          <nav className="hidden lg:flex items-center gap-5 mx-auto text-[13.5px] font-bold text-[var(--muted)]" aria-label="Primary">
            {NAV_LINKS.map((item) => {
              const active = item.href === '/explore' && pathname.startsWith('/explore');
              return item.href.startsWith('/#') ? (
                <a
                  key={item.label}
                  href={item.href}
                  className="py-1.5 border-b-2 border-transparent hover:text-[var(--primary)] hover:border-[var(--primary)] transition-colors"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  to={item.href}
                  className={`py-1.5 border-b-2 transition-colors ${
                    active
                      ? 'text-[var(--primary)] border-[var(--primary)]'
                      : 'border-transparent hover:text-[var(--primary)] hover:border-[var(--primary)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-9 h-9 rounded-xl border border-[var(--line)] bg-[var(--surface-solid)]/60 grid place-items-center text-[var(--ink)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              to="/login"
              className={`px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient shadow-lg shadow-emerald-900/25 hover:brightness-110 transition ${
                pathname === '/login' ? 'ring-2 ring-emerald-400/60' : ''
              }`}
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile app-like bottom nav */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-50 border-t border-[var(--line)] bg-[var(--surface)] backdrop-blur-xl px-2 py-1.5 flex justify-around"
      >
        {[
          { to: '/', label: 'Home', Icon: Home },
          { to: '/explore', label: 'Explore', Icon: Compass },
          { to: '/#activities', label: 'Events', Icon: Calendar, anchor: true },
          { to: '/#blood', label: 'Support', Icon: Heart, anchor: true },
          { to: '/login', label: 'Sign in', Icon: User },
        ].map(({ to, label, Icon, anchor }) =>
          anchor ? (
            <a key={label} href={to} className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10.5px] font-bold text-[var(--muted)] hover:text-[var(--primary)]">
              <Icon className="w-4 h-4" />
              {label}
            </a>
          ) : (
            <Link
              key={label}
              to={to}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10.5px] font-bold transition-colors ${
                pathname === to ? 'text-[var(--primary)] bg-[var(--primary-soft)]' : 'text-[var(--muted)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          )
        )}
      </nav>
    </>
  );
}
