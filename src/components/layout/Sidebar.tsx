// File: src/components/layout/Sidebar.tsx
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FiHome, FiPieChart, FiTrendingUp, FiUsers, FiBox, FiFileText, FiLogOut
} from "react-icons/fi";

const NAV_ITEMS = [
  { label: "Dashboard", icon: FiHome, href: "/dashboard" },
  { label: "Executive", icon: FiPieChart, href: "/dashboard/executive" },
  { label: "Analytics", icon: FiTrendingUp, href: "/dashboard/analytics" },
  { label: "Customers", icon: FiUsers, href: "/dashboard/customers" },
  { label: "Products", icon: FiBox, href: "/dashboard/inventory" },
  { label: "Bulk Upload", icon: FiFileText, href: "/dashboard/bulk-upload" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  };

  return (
    <aside className="w-64 h-screen bg-white dark:bg-dark-card border-r border-gray-100 dark:border-dark-border flex flex-col fixed left-0 top-0 z-50 transition-all duration-300">
      <div className="p-8 flex items-center gap-3">
        <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/20">
          <FiPieChart className="text-white text-xl" />
        </div>
        <span className="font-display font-black text-xl tracking-tight text-gray-900 dark:text-white">EliteBI</span>
      </div>

      <nav className="flex-1 px-4 space-y-2 mt-4">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link 
              key={item.href} 
              href={item.href}
              className={`flex items-center gap-4 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group ${
                isActive 
                  ? "bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400" 
                  : "text-gray-500 hover:bg-gray-50 dark:hover:bg-dark-bg hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <item.icon className={`text-lg transition-colors ${isActive ? "text-primary-600 dark:text-primary-400" : "group-hover:text-primary-500"}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-6 border-t border-gray-100 dark:border-dark-border">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-4 px-4 py-3 text-gray-400 hover:text-red-500 transition-colors text-sm font-bold uppercase tracking-widest"
        >
          <FiLogOut className="text-lg" />
          Logout
        </button>
      </div>
    </aside>
  );
}
