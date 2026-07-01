"use client";

import { useEffect, useState, useCallback } from "react";
import { FiEdit2, FiTrash2, FiSearch, FiCheck, FiX, FiDownload, FiInfo, FiFileText, FiChevronLeft, FiChevronRight, FiFilter, FiTrendingUp, FiCreditCard } from "react-icons/fi";
import { useAuth } from "@/lib/AuthContext";
import toast from "react-hot-toast";

interface Sale {
  id: number;
  productName: string;
  category: string;
  quantity: number;
  salesAmount: number;
  costPrice: number;
  profit: number;
  date: string;
  region: string;
}

export default function SalesManagement() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<Sale>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sales");
      const data = await res.json();
      if (res.ok) setSales(data);
    } catch {
      toast.error("Network error fetching sales");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDelete = async (id: number) => {
    if (!isAdmin) return toast.error("Action restricted to Administrators");
    if (!confirm("Are you sure you want to delete this record?")) return;

    try {
      const res = await fetch(`/api/sales/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Transaction purged successfully");
        setSales(sales.filter((s) => s.id !== id));
      } else {
        toast.error("Failed to delete record");
      }
    } catch {
      toast.error("Critical error during purge operation");
    }
  };

  const handleEdit = (sale: Sale) => {
    if (!isAdmin) return toast.error("Action restricted to Administrators");
    setEditingId(sale.id);
    setEditFormData({ ...sale, date: new Date(sale.date).toISOString().split('T')[0] });
  };

  const handleSaveEdit = async () => {
    try {
      const res = await fetch(`/api/sales/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editFormData),
      });

      if (res.ok) {
        toast.success("Transaction metrics updated");
        setEditingId(null);
        fetchData();
      } else {
        toast.error("Failed to update record");
      }
    } catch {
      toast.error("Critical error during update");
    }
  };

  const exportCSV = () => {
    const csvData = sales.map(s => `${s.date},${s.productName},${s.category},${s.salesAmount},${s.profit}`).join('\n');
    const blob = new Blob([`Date,Product,Category,Sales,Profit\n${csvData}`], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales_report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast.success("CSV Report generated successfully!");
  };

  const filteredSales = sales.filter((sale) =>
    sale.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sale.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sale.region.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredSales.length / itemsPerPage);
  const paginatedSales = filteredSales.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const stats = {
    total: sales.reduce((a, b) => a + b.salesAmount, 0),
    count: sales.length,
    profit: sales.reduce((a, b) => a + b.profit, 0)
  };

  return (
    <div className="space-y-10 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
           <div className="flex items-center gap-2 mb-1">
             <FiFileText className="text-primary-600 text-xs" />
             <span className="text-[10px] font-black text-primary-600 uppercase tracking-[0.3em]">Operational Logs</span>
           </div>
           <h1 className="text-4xl font-display font-black tracking-tight text-gray-900 dark:text-white">
             Record <span className="text-primary-600">Management</span>
           </h1>
           <p className="text-gray-500 font-medium text-sm mt-1">Audit and update distributed transaction records.</p>
        </div>
        
        <div className="flex items-center gap-3">
           <button 
             onClick={exportCSV}
             className="flex items-center gap-2 px-6 py-2.5 bg-white dark:bg-dark-card border border-gray-100 dark:border-dark-border rounded-xl text-[11px] font-black uppercase tracking-widest hover:bg-gray-50 transition-all shadow-soft"
           >
              <FiDownload className="text-sm" /> Generate Report
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-white dark:bg-dark-card p-6 rounded-2xl border border-gray-100 dark:border-dark-border shadow-soft flex items-center gap-4">
            <div className="p-3 bg-primary-50 dark:bg-primary-500/10 rounded-xl">
               <FiTrendingUp className="text-primary-600" />
            </div>
            <div>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Transaction Value</p>
               <p className="text-xl font-display font-black">${stats.total.toLocaleString()}</p>
            </div>
         </div>
         <div className="bg-white dark:bg-dark-card p-6 rounded-2xl border border-gray-100 dark:border-dark-border shadow-soft flex items-center gap-4">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl">
               <FiCheck className="text-emerald-600" />
            </div>
            <div>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Aggregate Net Yield</p>
               <p className="text-xl font-display font-black text-emerald-600">${stats.profit.toLocaleString()}</p>
            </div>
         </div>
         <div className="bg-white dark:bg-dark-card p-6 rounded-2xl border border-gray-100 dark:border-dark-border shadow-soft flex items-center gap-4">
            <div className="p-3 bg-amber-50 dark:bg-amber-500/10 rounded-xl">
               <FiCreditCard className="text-amber-600" />
            </div>
            <div>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Operational Volume</p>
               <p className="text-xl font-display font-black">{stats.count} Transactions</p>
            </div>
         </div>
      </div>

      <div className="bg-white dark:bg-dark-card rounded-3xl border border-gray-100 dark:border-dark-border shadow-soft overflow-hidden">
        <div className="p-8 border-b border-gray-100 dark:border-dark-border flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
           <div>
              <h3 className="text-lg font-display font-black text-gray-900 dark:text-white uppercase tracking-widest">Transaction Ledger</h3>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">Real-time mutation audit capability</p>
           </div>
           
           <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="relative flex-1 md:w-80">
                 <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                 <input 
                    type="text" 
                    placeholder="Search records by product, category, region..."
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                    className="w-full pl-12 pr-4 py-2.5 bg-gray-50 dark:bg-dark-bg border border-gray-100 dark:border-dark-border rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                 />
              </div>
           </div>
        </div>

        <div className="overflow-x-auto">
           <table className="w-full">
              <thead>
                 <tr className="bg-gray-50/50 dark:bg-black/20 text-left">
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Date / Timestamp</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Product Line</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Category</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 text-right">Sales Amount</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 text-right">Yield</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 text-center">Governance</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-dark-border">
                 {loading ? (
                    [...Array(6)].map((_, i) => (
                      <tr key={i}><td colSpan={6} className="px-8 py-5"><div className="h-5 bg-gray-100 dark:bg-dark-bg animate-pulse rounded-lg" /></td></tr>
                    ))
                 ) : paginatedSales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-primary-50/30 dark:hover:bg-primary-500/5 transition-colors group">
                       <td className="px-8 py-5">
                          {editingId === sale.id ? (
                             <input type="date" value={editFormData.date as string} onChange={(e) => setEditFormData({ ...editFormData, date: e.target.value })} className="bg-white dark:bg-dark-bg border-primary-500 rounded px-2 py-1 text-xs" />
                          ) : (
                             <p className="text-xs font-bold text-gray-500">{new Date(sale.date).toLocaleDateString()}</p>
                          )}
                       </td>
                       <td className="px-8 py-5">
                          {editingId === sale.id ? (
                             <input value={editFormData.productName} onChange={(e) => setEditFormData({ ...editFormData, productName: e.target.value })} className="bg-white dark:bg-dark-bg border-primary-500 rounded px-2 py-1 text-sm font-bold w-full" />
                          ) : (
                             <p className="font-bold text-gray-900 dark:text-white text-sm">{sale.productName}</p>
                          )}
                       </td>
                       <td className="px-8 py-5 text-xs font-black uppercase text-gray-400">{sale.category}</td>
                       <td className="px-8 py-5 text-right font-display font-black text-sm text-primary-600">
                          {editingId === sale.id ? (
                             <input type="number" value={editFormData.salesAmount} onChange={(e) => setEditFormData({ ...editFormData, salesAmount: parseFloat(e.target.value) })} className="bg-white dark:bg-dark-bg border-primary-500 rounded px-2 py-1 text-right w-24" />
                          ) : `$${sale.salesAmount.toLocaleString()}`}
                       </td>
                       <td className="px-8 py-5 text-right">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black tracking-widest ${sale.profit >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
                             ${sale.profit.toLocaleString()}
                          </span>
                       </td>
                       <td className="px-8 py-5 text-center">
                          {isAdmin ? (
                             <div className="flex items-center justify-center gap-2">
                                {editingId === sale.id ? (
                                   <>
                                      <button onClick={handleSaveEdit} className="p-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-all shadow-md"><FiCheck /></button>
                                      <button onClick={() => setEditingId(null)} className="p-2 bg-gray-400 text-white rounded-lg hover:bg-gray-500 transition-all shadow-md"><FiX /></button>
                                   </>
                                ) : (
                                   <>
                                      <button onClick={() => handleEdit(sale)} className="p-2 bg-primary-50 text-primary-600 rounded-lg hover:bg-primary-600 hover:text-white transition-all"><FiEdit2 /></button>
                                      <button onClick={() => handleDelete(sale.id)} className="p-2 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-600 hover:text-white transition-all"><FiTrash2 /></button>
                                   </>
                                )}
                             </div>
                          ) : (
                             <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest opacity-40">Protected</span>
                          )}
                       </td>
                    </tr>
                 ))}
                 {!loading && paginatedSales.length === 0 && (
                    <tr><td colSpan={6} className="px-8 py-20 text-center text-gray-400 italic font-medium">No transactions found matching your audit criteria.</td></tr>
                 )}
              </tbody>
           </table>
        </div>

        <div className="p-8 bg-gray-50/50 dark:bg-black/10 border-t border-gray-100 dark:border-dark-border flex items-center justify-between">
           <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
              Audit Index: <span className="text-gray-900 dark:text-white">{(currentPage-1)*itemsPerPage + 1} - {Math.min(currentPage*itemsPerPage, filteredSales.length)}</span> of <span className="text-gray-900 dark:text-white">{filteredSales.length}</span>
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
                 {[...Array(Math.min(5, totalPages))].map((_, i) => (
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
