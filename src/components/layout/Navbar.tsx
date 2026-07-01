// File: src/components/layout/Navbar.tsx
"use client";

import { FiBell, FiSearch, FiSun, FiMoon, FiUser } from "react-icons/fi";
import { useState, useEffect } from "react";

export default function Navbar() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    if (document.documentElement.classList.contains("dark")) setDark(true);
  }, []);

  const toggleDark = () => {
    document.documentElement.classList.toggle("dark");
    setDark(!dark);
  };

  return (
    <header className="h-20 bg-white/80 dark:bg-dark-card/80 backdrop-blur-md border-b border-gray-100 dark:border-dark-border sticky top-0 z-40 px-10 flex items-center justify-between">
      <div className="flex items-center bg-gray-50 dark:bg-dark-bg px-4 py-2 rounded-xl border border-gray-100 dark:border-dark-border w-96">
        <FiSearch className="text-gray-400" />
        <input 
          type="text" 
          placeholder="Search analytics, customers, SKUs..." 
          className="bg-transparent border-none outline-none px-3 text-sm w-full font-medium" 
        />
      </div>

      <div className="flex items-center gap-6">
        <button 
          onClick={toggleDark}
          className="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-dark-bg transition-colors text-gray-500"
        >
          {dark ? <FiSun className="text-xl" /> : <FiMoon className="text-xl" />}
        </button>
        
        <button className="relative p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-dark-bg transition-colors text-gray-500">
          <FiBell className="text-xl" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-dark-card" />
        </button>

        <div className="flex items-center gap-4 pl-4 border-l border-gray-100 dark:border-dark-border">
          <div className="text-right">
            <p className="text-sm font-bold text-gray-900 dark:text-white leading-none">Admin User</p>
            <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest mt-1">Enterprise Lead</p>
          </div>
          <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-xl flex items-center justify-center text-white shadow-soft">
            <FiUser className="text-xl" />
          </div>
        </div>
      </div>
    </header>
  );
}
