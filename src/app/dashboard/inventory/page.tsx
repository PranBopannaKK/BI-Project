"use client";

import { useEffect, useState, useMemo } from "react";
import { FiPieChart, FiShoppingBag, FiDollarSign, FiActivity, FiBox, FiTrendingUp, FiSearch, FiChevronLeft, FiChevronRight, FiFilter } from "react-icons/fi";
import { Sale } from "@/lib/analytics";
import toast from "react-hot-toast";

export default function InventoryDashboard() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    fetch("/api/sales")
      .then(res => res.json())
      .then(data => {
        if (!data.error) setSales(data);
      })
      .catch(() => toast.error("Inventory Engine Failure."))
      .finally(() => setLoading(false));
  }, []);

  const productStats = useMemo(() => {
    const map: Record<string, any> = {};
    sales.forEach(s => {
      if (!map[s.productName]) {
        map[s.productName] = { 
          name: s.productName, 
          category: s.category, 
          qty: 0, 
          revenue: 0, 
          profit: 0 
        };
      }
      map[s.productName].qty += Number(s.quantity || 1);
      map[s.productName].revenue += s.salesAmount;
      map[s.productName].profit += s.profit;
    });
    
    let filtered = Object.values(map);
    if (searchTerm) {
      filtered = filtered.filter((p: any) => 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        p.category.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    return filtered.sort((a: any, b: any) => b.revenue - a.revenue);
  }, [sales, searchTerm]);

  // Pagination Logic
  const totalPages = Math.ceil(productStats.length / itemsPerPage);
  const paginatedStats = productStats.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
        <p className="text-sm font-display font-bold text-primary-600 tracking-widest uppercase">Auditing SKU Matrix...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-10 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
           <div className="flex items-center gap-2 mb-1">
             <FiBox className="text-primary-600 text-xs" />
             <span className="text-[10px] font-black text-primary-600 uppercase tracking-[0.3em]">Portfolio Intelligence</span>
           </div>
           <h1 className="text-4xl font-display font-black tracking-tight text-gray-900 dark:text-white">
             Product <span className="text-primary-600">Inventory</span>
           </h1>
           <p className="text-gray-500 font-medium text-sm mt-1">Cross-categorical performance & demand forecasting.</p>
        </div>
        
        <div className="bg-white dark:bg-dark-card p-4 rounded-2xl border border-gray-100 dark:border-dark-border shadow-soft flex items-center gap-4">
           <div className="p-3 bg-primary-50 dark:bg-primary-500/10 rounded-xl">
             <FiShoppingBag className="text-primary-600 text-xl" />
           </div>
           <div>
              <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Active SKUs</p>
              <p className="text-xl font-display font-black text-gray-900 dark:text-white">{productStats.length}</p>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         {productStats.slice(0, 3).map((p, i) => (
           <div key={i} className="bg-white dark:bg-dark-card p-8 rounded-3xl border border-gray-100 dark:border-dark-border shadow-soft group hover:shadow-premium transition-all duration-300 relative overflow-hidden">
              <div className="relative z-10">
                 <div className="flex justify-between items-start mb-6">
                    <div>
                       <div className="flex items-center gap-2 mb-1">
                          <span className={`w-2 h-2 rounded-full ${i === 0 ? "bg-amber-500" : i === 1 ? "bg-slate-400" : "bg-orange-400"}`} />
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Top Performer #{i+1}</p>
                       </div>
                       <h4 className="text-xl font-display font-black tracking-tight text-gray-900 dark:text-white line-clamp-1">{p.name}</h4>
                    </div>
                    <FiTrendingUp className="text-primary-600 text-2xl group-hover:scale-125 transition-transform" />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-gray-50 dark:bg-dark-bg border border-gray-100 dark:border-dark-border">
                       <p className="text-[9px] font-black uppercase text-gray-400 mb-1 tracking-widest">Revenue</p>
                       <p className="font-display font-black text-sm text-gray-900 dark:text-white">${p.revenue.toLocaleString()}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20">
                       <p className="text-[9px] font-black uppercase text-emerald-600 mb-1 tracking-widest">Efficiency</p>
                       <p className="font-display font-black text-sm text-emerald-600">${p.profit.toLocaleString()}</p>
                    </div>
                 </div>
              </div>
              <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-primary-600/5 rounded-full blur-2xl group-hover:bg-primary-600/10 transition-colors" />
           </div>
         ))}
      </div>

      <div className="bg-white dark:bg-dark-card rounded-3xl border border-gray-100 dark:border-dark-border shadow-soft overflow-hidden">
        <div className="p-8 border-b border-gray-100 dark:border-dark-border flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
           <div>
              <h3 className="text-lg font-display font-black text-gray-900 dark:text-white uppercase tracking-widest">SKU Matrix</h3>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">Global Product Analytics</p>
           </div>
           
           <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="relative flex-1 md:w-80">
                 <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                 <input 
                    type="text" 
                    placeholder="Search by SKU or Category..."
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                    className="w-full pl-12 pr-4 py-2.5 bg-gray-50 dark:bg-dark-bg border border-gray-100 dark:border-dark-border rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                 />
              </div>
              <button className="p-2.5 bg-gray-50 dark:bg-dark-bg border border-gray-100 dark:border-dark-border rounded-xl text-gray-500 hover:bg-gray-100 transition-colors">
                 <FiFilter />
              </button>
           </div>
        </div>

        <div className="overflow-x-auto">
           <table className="w-full">
              <thead>
                 <tr className="bg-gray-50/50 dark:bg-black/20 text-left">
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Product Line / Category</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 text-center">Volume</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 text-right">Revenue</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 text-right">Profit</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 text-right">Margin Efficiency</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-dark-border">
                 {paginatedStats.map((p, i) => (
                    <tr key={i} className="hover:bg-primary-50/30 dark:hover:bg-primary-500/5 transition-colors group cursor-default">
                       <td className="px-8 py-5">
                          <p className="font-bold text-gray-900 dark:text-white text-sm group-hover:text-primary-600 transition-colors">{p.name}</p>
                          <p className="text-[10px] text-gray-400 font-black uppercase mt-0.5">{p.category}</p>
                       </td>
                       <td className="px-8 py-5 text-center">
                          <span className="px-3 py-1 bg-gray-100 dark:bg-dark-bg rounded-lg text-xs font-black text-gray-600 dark:text-gray-400">{p.qty}</span>
                       </td>
                       <td className="px-8 py-5 text-right font-display font-black text-sm text-gray-900 dark:text-white">${p.revenue.toLocaleString()}</td>
                       <td className="px-8 py-5 text-right font-display font-black text-sm text-emerald-500">${p.profit.toLocaleString()}</td>
                       <td className="px-8 py-5 text-right">
                          <div className="flex items-center justify-end gap-3">
                             <div className="w-24 bg-gray-100 dark:bg-dark-bg h-1.5 rounded-full overflow-hidden hidden md:block">
                                <div 
                                   className="bg-primary-600 h-full rounded-full" 
                                   style={{ width: `${(p.profit / (p.revenue || 1)) * 100}%` }}
                                />
                             </div>
                             <span className="font-display font-black text-primary-600 text-sm">
                                {((p.profit / (p.revenue || 1)) * 100).toFixed(1)}%
                             </span>
                          </div>
                       </td>
                    </tr>
                 ))}
              </tbody>
           </table>
        </div>

        <div className="p-8 bg-gray-50/50 dark:bg-black/10 border-t border-gray-100 dark:border-dark-border flex items-center justify-between">
           <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
              Showing <span className="text-gray-900 dark:text-white">{paginatedStats.length}</span> of <span className="text-gray-900 dark:text-white">{productStats.length}</span> entries
           </p>
           
           <div className="flex items-center gap-2">
              <button 
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="p-2 border border-gray-200 dark:border-dark-border rounded-lg hover:bg-white dark:hover:bg-dark-bg disabled:opacity-30 transition-all shadow-sm"
              >
                 <FiChevronLeft />
              </button>
              <div className="flex items-center gap-1">
                 {[...Array(totalPages)].map((_, i) => (
                    <button 
                       key={i}
                       onClick={() => setCurrentPage(i + 1)}
                       className={`w-8 h-8 rounded-lg text-xs font-black transition-all ${
                          currentPage === i + 1 
                             ? "bg-primary-600 text-white shadow-lg shadow-primary-500/30" 
                             : "hover:bg-white dark:hover:bg-dark-bg text-gray-400"
                       }`}
                    >
                       {i + 1}
                    </button>
                 ))}
              </div>
              <button 
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="p-2 border border-gray-200 dark:border-dark-border rounded-lg hover:bg-white dark:hover:bg-dark-bg disabled:opacity-30 transition-all shadow-sm"
              >
                 <FiChevronRight />
              </button>
           </div>
        </div>
      </div>
    </div>
  );
}
