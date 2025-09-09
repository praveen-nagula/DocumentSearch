import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { SunIcon, MoonIcon } from '@heroicons/react/24/outline';

export default function Navbar() {
  const [dark, setDark] = useState(false);

  const toggleTheme = () => {
    const root = document.documentElement;
    if (dark) {
      root.classList.remove('dark');
      localStorage.removeItem('theme');
    } else {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    }
    setDark(!dark);
  };

  React.useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
      setDark(true);
    }
  }, []);

  const linkBase = 'px-3 py-2 rounded-md text-sm font-medium transition-colors';

  return (
    <header className="w-full backdrop-blur bg-white/70 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 mb-8">
      <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-16">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-tr from-brand-500 to-brand-700 flex items-center justify-center text-white font-bold shadow-soft">AI</div>
          <h1 className="text-xl sm:text-2xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-brand-600 to-brand-500">
            Document Search
          </h1>
        </div>
        <nav className="hidden sm:flex gap-2">
          <NavLink to="/" end className={({ isActive }) => `${linkBase} ${isActive ? 'bg-brand-600 text-white shadow' : 'text-slate-600 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-slate-800 hover:text-brand-700'}`}>Upload</NavLink>
          <NavLink to="/ask" className={({ isActive }) => `${linkBase} ${isActive ? 'bg-brand-600 text-white shadow' : 'text-slate-600 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-slate-800 hover:text-brand-700'}`}>Ask</NavLink>
          <NavLink to="/about" className={({ isActive }) => `${linkBase} ${isActive ? 'bg-brand-600 text-white shadow' : 'text-slate-600 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-slate-800 hover:text-brand-700'}`}>About</NavLink>
        </nav>
        <div className="flex items-center gap-2">
          <button onClick={toggleTheme} aria-label="Toggle dark mode" className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            {dark ? <SunIcon className="h-5 w-5 text-amber-400" /> : <MoonIcon className="h-5 w-5 text-slate-600 dark:text-slate-300" />}
          </button>
          <a href="https://github.com/praveen-nagula/DocumentSearch" target="_blank" rel="noreferrer" className="hidden sm:inline text-xs font-semibold text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-400">GitHub</a>
        </div>
      </div>
    </header>
  );
}
