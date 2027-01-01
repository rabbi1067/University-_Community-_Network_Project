import { Link } from 'react-router-dom';
import { BrandLogo } from '../ui/BrandLogo';

const SOCIALS = [
  {
    name: 'LinkedIn',
    url: 'https://www.linkedin.com/in/fazleyrabbi1067/',
    path: 'M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14zm-9.5 14v-6.5H7V17h2.5zM8.25 9.4a1.45 1.45 0 1 0 0-2.9 1.45 1.45 0 0 0 0 2.9zM17 17v-3.8c0-2.1-1.12-3.08-2.62-3.08-1.2 0-1.74.66-2.04 1.13V10.5H10c.03.65 0 6.5 0 6.5h2.5v-3.63c0-.2.01-.4.07-.54.16-.4.52-.82 1.13-.82.8 0 1.12.61 1.12 1.5V17H17z',
  },
  {
    name: 'GitHub',
    url: 'https://github.com/rabbi1067',
    path: 'M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.94.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2z',
  },
  {
    name: 'X',
    url: 'https://x.com/FazleRabbi56251',
    path: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  },
  {
    name: 'Facebook',
    url: 'https://www.facebook.com/fazleyrabbi1067/',
    path: 'M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.87.24-1.46 1.49-1.46h1.6V4.94c-.28-.04-1.23-.12-2.34-.12-2.31 0-3.9 1.41-3.9 4V11H7.7v3h2.65v8h3.15z',
  },
];

export function Footer() {
  return (
    <footer className="mt-14 border-t border-[var(--line)] bg-[var(--surface)] backdrop-blur-xl pb-20 lg:pb-6">
      <div className="max-w-[1240px] mx-auto px-4 pt-8 pb-4">
        <div className="hidden md:grid grid-cols-4 gap-8 pb-6 border-b border-[var(--line)]">
          <div>
            <BrandLogo to="/" full />
            <p className="text-xs text-[var(--muted)] mt-3 max-w-[260px] leading-relaxed">
              One unified community platform connecting all eight division associations at Southeast University.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink)] mb-2.5">Explore</h4>
            <div className="flex flex-col gap-1.5 text-sm text-[var(--muted)]">
              <Link to="/explore" className="hover:text-[var(--primary)]">All Associations</Link>
              <a href="/#activities" className="hover:text-[var(--primary)]">Activities</a>
              <a href="/#campaigns" className="hover:text-[var(--primary)]">Campaigns</a>
            </div>
          </div>
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink)] mb-2.5">Support</h4>
            <div className="flex flex-col gap-1.5 text-sm text-[var(--muted)]">
              <a href="/#blood" className="hover:text-[var(--primary)]">Blood Calls</a>
              <a href="/#notices" className="hover:text-[var(--primary)]">Official Notices</a>
              <a href="/#services" className="hover:text-[var(--primary)]">Student Services</a>
            </div>
          </div>
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink)] mb-2.5">Account</h4>
            <div className="flex flex-col gap-1.5 text-sm text-[var(--muted)]">
              <Link to="/login" className="hover:text-[var(--primary)]">Sign in</Link>
              <Link to="/login?mode=register" className="hover:text-[var(--primary)]">Join Association</Link>
              <Link to="/login?mode=forgot" className="hover:text-[var(--primary)]">Reset Password</Link>
            </div>
          </div>
        </div>
        <div className="pt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--muted)]">
          <span>© {new Date().getFullYear()} University Community Network (UCN) · Southeast University · All rights reserved.</span>
          <div className="flex items-center gap-2" aria-label="Developer social links">
            {SOCIALS.map((s) => (
              <a
                key={s.name}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.name}
                title={s.name}
                className="w-8 h-8 rounded-lg border border-[var(--line)] bg-[var(--surface-alt)] grid place-items-center text-[var(--muted)] hover:text-[var(--primary)] hover:border-[var(--primary)] hover:-translate-y-0.5 transition-all"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d={s.path} />
                </svg>
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
