"use client";

import { ReactNode } from "react";
import { FiTrendingUp, FiTrendingDown } from "react-icons/fi";

interface KpiCardProps {
  title: string;
  value: string;
  icon: ReactNode;
  change?: number;
  color: "indigo" | "emerald" | "amber" | "rose" | "sky" | string;
  delay?: number;
}

export default function KpiCard({ title, value, icon, change, color, delay = 0 }: KpiCardProps) {
  const getColorClasses = (c: string) => {
    switch (c) {
      case "indigo": return "bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400";
      case "emerald": return "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400";
      case "amber": return "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400";
      case "rose": return "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400";
      case "sky": return "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400";
      default: return "bg-gray-50 text-gray-600 dark:bg-gray-500/10 dark:text-gray-400";
    }
  };

  return (
    <div
      className="bg-white dark:bg-dark-card p-6 rounded-2xl border border-gray-100 dark:border-dark-border shadow-soft hover:shadow-premium transition-all duration-300 group opacity-0 animate-slide-up"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-xl transition-transform duration-300 group-hover:scale-110 ${getColorClasses(color)}`}>
          {icon}
        </div>
        {change !== undefined && (
          <div className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
            change >= 0 ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400" : "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
          }`}>
            {change >= 0 ? <FiTrendingUp /> : <FiTrendingDown />}
            {Math.abs(change).toFixed(1)}%
          </div>
        )}
      </div>
      
      <div>
        <h4 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
          {title}
        </h4>
        <p className="text-3xl font-display font-black text-gray-900 dark:text-white tracking-tight">
          {value}
        </p>
        <p className="text-xs text-gray-400 mt-2 font-medium">vs. previous cycle</p>
      </div>
    </div>
  );
}
