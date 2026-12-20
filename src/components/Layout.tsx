import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { EXPERIMENTS } from '../data/experiments';
import { References } from './References';

export function Layout() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => { window.scrollTo(0, 0); setOpen(false); }, [pathname]);

  const link = ({ isActive }: { isActive: boolean }) =>
    `block py-2 xl:py-1 border-b ${isActive ? 'border-aqua text-paper' : 'border-transparent text-mist hover:text-paper'}`;

  return (
    <>
      <button type="button" onClick={() => document.getElementById('main')?.focus()}
        className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-paper focus:p-2 focus:text-ink">
        Skip to content
      </button>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-midnight/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 px-5 py-3">
          <Link to="/" className="display text-xl">Flight&nbsp;Lab</Link>
          <a href="https://www.buymeacoffee.com/willjesuis" target="_blank" rel="noopener noreferrer" aria-label="Buy me a coffee"
            className="ml-auto flex items-center gap-2 border border-amber px-3 py-1 text-sm text-amber hover:bg-amber hover:text-midnight xl:order-last xl:ml-0">
            <span aria-hidden="true">☕</span><span className="hidden min-[420px]:inline">Buy me a coffee</span>
          </a>
          <button type="button" className="eyebrow py-1 xl:hidden" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>
            {open ? 'Close' : 'Menu'}
          </button>
          <nav id="nav" aria-label="Main" className={`${open ? 'block' : 'hidden'} w-full xl:block xl:w-auto`}>
            <ul className="flex flex-col gap-x-5 text-[0.95rem] xl:flex-row">
              <li><NavLink to="/" end className={link}>Home</NavLink></li>
              {EXPERIMENTS.map((e) => (
                <li key={e.id}>
                  {e.path ? (
                    <NavLink to={e.path} className={link}>{e.nav}</NavLink>
                  ) : (
                    <span className="block py-2 text-mist xl:py-1">{e.nav}</span>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="outline-none"><Outlet /><References /></main>
      <footer className="border-t border-white/10 px-5 py-10 text-mist">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-4 text-sm">
          <p>Flight Lab — mathematics you can throw. Runs entirely in your browser.</p>
          <p>Models are educational idealisations, not CFD.</p>
        </div>
        <p className="mx-auto mt-6 max-w-7xl text-xs opacity-80">Small print: this site counts visits with <a href="https://www.goatcounter.com/" rel="noopener" className="underline">GoatCounter</a>, a privacy-friendly counter that doesn't use cookies or follow you around other sites. It doesn't store anything on your device; GoatCounter only counts anonymous page visits.</p>
      </footer>
    </>
  );
}
