"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  FiGrid, FiShoppingBag, FiUsers, FiMap, FiLogOut, FiMenu, FiX, FiSun, FiMoon, FiShield,
  FiTrendingUp, FiSettings, FiActivity, FiDatabase
} from "react-icons/fi";
import { useTheme } from "next-themes";
import { useAuth } from "@/lib/AuthContext";
import toast from "react-hot-toast";

const dashboardGroups = [
  {
    title: "BI Intelligence",
    items: [
      { href: "/dashboard/executive", label: "Executive View", icon: FiShield, roles: ["ADMIN", "ANALYST", "VIEWER"] },
      { href: "/dashboard/analytics", label: "Predictive Analytics", icon: FiActivity, roles: ["ADMIN", "ANALYST"] },
    ]
  },
  {
    title: "Operations",
    items: [
      { href: "/dashboard/sales", label: "Sales Performance", icon: FiShoppingBag, roles: ["ADMIN", "ANALYST", "VIEWER"] },
      { href: "/dashboard/customers", label: "Customer Loyalty", icon: FiUsers, roles: ["ADMIN", "ANALYST"] },
      { href: "/dashboard/inventory", label: "Product Management", icon: FiDatabase, roles: ["ADMIN", "ANALYST"] },
    ]
  },
  {
    title: "Management",
    items: [
      { href: "/dashboard/bulk-upload", label: "Data Engineering", icon: FiSettings, roles: ["ADMIN"] },
    ]
  }
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("BI Session Terminated.");
    router.push("/");
  };

  const sidebarContent = (
    <>
      <div className="p-6 border-b border-gray-200 dark:border-dark-border">
        <Link href="/dashboard/executive" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/30 ring-2 ring-indigo-500/20">
            <FiActivity className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-black text-gray-900 dark:text-white leading-tight tracking-tighter">
              Elite BI <span className="text-indigo-500">Suite</span>
            </h1>
            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">
               Predictive Analytics Engine
            </p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 p-4 space-y-8 overflow-y-auto custom-scrollbar">
        {dashboardGroups.map((group) => {
          const visibleItems = group.items.filter(item => !user || item.roles.includes(user.role));
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.title}>
              <p className="px-4 py-2 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 opacity-60">
                {group.title}
              </p>
              <div className="space-y-1">
                {visibleItems.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                        isActive 
                          ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/20" 
                          : "text-gray-500 hover:bg-gray-100 dark:hover:bg-dark-card dark:text-gray-400"
                      }`}
                    >
                      <item.icon className={`w-5 h-5 ${isActive ? "text-white" : ""}`} />
                      <span className="font-bold text-sm tracking-tight">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-black/10">
        {mounted && user && (
           <div className="flex items-center gap-3 px-4 py-3 mb-4 rounded-2xl bg-white dark:bg-dark-card border border-gray-100 dark:border-dark-border shadow-sm">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-gray-200 via-gray-100 to-white dark:from-indigo-600 dark:to-purple-600 flex items-center justify-center text-indigo-600 dark:text-white border border-gray-200 dark:border-indigo-400/30">
                <FiShield className="w-4 h-4" />
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-black truncate text-gray-900 dark:text-white">{user.name}</p>
                <div className="flex items-center gap-1">
                  <div className={`w-1.5 h-1.5 rounded-full ${user.role === 'ADMIN' ? 'bg-red-500' : 'bg-emerald-500'}`} />
                  <p className="text-[10px] text-gray-500 font-black uppercase tracking-tighter">{user.role}</p>
                </div>
              </div>
           </div>
        )}
        
        <div className="flex gap-2">
           <button
             onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
             className="p-3 rounded-xl bg-white dark:bg-dark-card text-gray-500 flex-1 hover:bg-indigo-600 hover:text-white transition-all shadow-sm border border-gray-100 dark:border-dark-border"
           >
             {mounted ? (theme === "dark" ? <FiSun className="mx-auto" /> : <FiMoon className="mx-auto" />) : <FiSun className="mx-auto" />}
           </button>
           <button
             onClick={handleLogout}
             className="p-3 rounded-xl bg-white dark:bg-dark-card text-red-500 flex-1 hover:bg-red-600 hover:text-white transition-all shadow-sm border border-gray-100 dark:border-dark-border"
           >
             <FiLogOut className="mx-auto" />
           </button>
        </div>
      </div>
    </>
  );

  return (
    <>
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="lg:hidden fixed top-6 right-6 z-50 p-3 rounded-2xl bg-white dark:bg-dark-surface shadow-2xl border border-gray-100 dark:border-dark-border"
      >
        {mobileOpen ? <FiX className="w-6 h-6" /> : <FiMenu className="w-6 h-6" />}
      </button>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-40" onClick={() => setMobileOpen(false)} />
      )}

      <aside className={`fixed top-0 left-0 z-40 h-screen w-72 bg-white dark:bg-dark-surface border-r border-gray-100 dark:border-dark-border flex flex-col transition-all duration-500 lg:translate-x-0 ${mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"}`}>
        {sidebarContent}
      </aside>
    </>
  );
}
