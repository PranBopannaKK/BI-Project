"use client";

import { useEffect, useState, useMemo } from "react";
import { FiUsers, FiAward, FiShoppingBag, FiActivity, FiUserPlus, FiArrowRight, FiShield, FiSearch, FiChevronLeft, FiChevronRight, FiFilter, FiUserCheck, FiDownload } from "react-icons/fi";
import { calculateRFM } from "@/lib/analytics";
import toast from "react-hot-toast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface CustomerData {
  id: number;
  name: string;
  email: string;
  totalSpent: number;
  frequency: number;
  segment: string;
  lastActive: string;
}

export default function CustomersDashboard() {
  const [customers, setCustomers] = useState<CustomerData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
   const [currentPage, setCurrentPage] = useState(1);
   const [isExporting, setIsExporting] = useState(false);
   const itemsPerPage = 10;

   const handleDownloadRFM = () => {
     if (customers.length === 0) return;
     setIsExporting(true);
     
     try {
       const doc = new jsPDF();
       const timestamp = new Date().toLocaleString();

       doc.setFillColor(5, 150, 105); // Emerald 600
       doc.rect(0, 0, 210, 45, 'F');
       
       doc.setTextColor(255, 255, 255);
       doc.setFontSize(24);
       doc.setFont("helvetica", "bold");
       doc.text("CUSTOMER RETENTION REPORT", 15, 20);
       
       doc.setFontSize(10);
       doc.setFont("helvetica", "normal");
       doc.text("RFM (RECENCY, FREQUENCY, MONETARY) SEGMENTATION ANALYSIS", 15, 28);
       doc.text(`Generated: ${timestamp}`, 15, 36);

       doc.setTextColor(31, 41, 55);
       doc.setFontSize(14);
       doc.setFont("helvetica", "bold");
       doc.text("1. LIFECYCLE PORTFOLIO SUMMARY", 15, 60);

       const tableData = customers.map(c => {
          const rfm = rfmMap.get(c.id)!;
          return [c.name, c.email, rfm.stage, `$${c.totalSpent.toLocaleString()}`, `${rfm.total}/15`];
       });

       autoTable(doc, {
         startY: 65,
         head: [['Identity', 'Email', 'Lifecycle Stage', 'Total LTV', 'RFM Score']],
         body: tableData,
         theme: 'striped',
         headStyles: { fillColor: [5, 150, 105] }
       });

       doc.save(`Elite_BI_Retention_Report_${new Date().toISOString().split('T')[0]}.pdf`);
       toast.success("RFM Analysis Generated.");
     } catch (err) {
       toast.error("Retention report export failure.");
     } finally {
       setIsExporting(false);
     }
   };

  useEffect(() => {
    fetch("/api/customers")
      .then(res => res.json())
      .then(data => {
        setCustomers(data);
        setLoading(false);
      })
      .catch(() => toast.error("Retention engine synchronization failed."));
  }, []);

  const rfmMap = useMemo(() => {
    const map = new Map<number, ReturnType<typeof calculateRFM>>();
    customers.forEach(c => map.set(c.id, calculateRFM(c, [])));
    return map;
  }, [customers]);

  const computedStats = useMemo(() => {
    if (customers.length === 0) return { avgLtv: 0, retentionPct: 0 };
    const avgLtv = customers.reduce((sum, c) => sum + c.totalSpent, 0) / customers.length;
    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const retained = customers.filter(c => new Date(c.lastActive) >= ninetyDaysAgo).length;
    return { avgLtv, retentionPct: (retained / customers.length) * 100 };
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    return customers.filter(c =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [customers, searchTerm]);

  const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage);
  const paginatedCustomers = filteredCustomers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
        <p className="text-sm font-display font-bold text-primary-600 tracking-widest uppercase">Analyzing RFM Lifecycle...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-10 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
           <div className="flex items-center gap-2 mb-1">
             <FiUserCheck className="text-primary-600 text-xs" />
             <span className="text-[10px] font-black text-primary-600 uppercase tracking-[0.3em]">Lifecycle Governance</span>
           </div>
           <h1 className="text-4xl font-display font-black tracking-tight text-gray-900 dark:text-white">
             Customer <span className="text-primary-600">RFM Matrix</span>
           </h1>
           <p className="text-gray-500 font-medium text-sm mt-1">Recency, Frequency, and Monetary enterprise scoring.</p>
        </div>

        <button 
          onClick={handleDownloadRFM}
          disabled={isExporting}
          className="flex items-center gap-4 px-8 py-3.5 bg-emerald-600 text-white rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] shadow-xl shadow-emerald-500/30 hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-50"
        >
          {isExporting ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <FiDownload className="text-lg" />}
          Download Retention Report
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-white dark:bg-dark-card p-6 rounded-2xl border border-gray-100 dark:border-dark-border shadow-soft flex items-center gap-4">
            <div className="p-3 bg-primary-50 dark:bg-primary-500/10 rounded-xl">
               <FiUsers className="text-primary-600" />
            </div>
            <div>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Portfolio Coverage</p>
               <p className="text-xl font-display font-black">{customers.length} Entities</p>
            </div>
         </div>
         <div className="bg-white dark:bg-dark-card p-6 rounded-2xl border border-gray-100 dark:border-dark-border shadow-soft flex items-center gap-4">
            <div className="p-3 bg-amber-50 dark:bg-amber-500/10 rounded-xl">
               <FiAward className="text-amber-600" />
            </div>
            <div>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Avg LTV Quality</p>
               <p className="text-xl font-display font-black text-amber-600">${computedStats.avgLtv.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
            </div>
         </div>
         <div className="bg-white dark:bg-dark-card p-6 rounded-2xl border border-gray-100 dark:border-dark-border shadow-soft flex items-center gap-4">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl">
               <FiShield className="text-emerald-600" />
            </div>
            <div>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Retention Yield (90d)</p>
               <p className="text-xl font-display font-black text-emerald-600">{computedStats.retentionPct.toFixed(1)}%</p>
            </div>
         </div>
      </div>

      <div className="bg-white dark:bg-dark-card rounded-3xl border border-gray-100 dark:border-dark-border shadow-soft overflow-hidden">
        <div className="p-8 border-b border-gray-100 dark:border-dark-border flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
           <div>
              <h3 className="text-lg font-display font-black text-gray-900 dark:text-white uppercase tracking-widest">Client Portfolio</h3>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">Lifecycle stage audit</p>
           </div>
           
           <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="relative flex-1 md:w-80">
                 <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                 <input 
                    type="text" 
                    placeholder="Search by name or email..."
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                    className="w-full pl-12 pr-4 py-2.5 bg-gray-50 dark:bg-dark-bg border border-gray-100 dark:border-dark-border rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                 />
              </div>
           </div>
        </div>

        <div className="overflow-x-auto">
           <table className="w-full text-left">
              <thead>
                 <tr className="bg-gray-50/50 dark:bg-black/20">
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Identity Portfolio</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Lifecycle State</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">RFM Scoring</th>
                    <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 text-right">Aggregate LTV</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-dark-border">
                 {paginatedCustomers.map((c, i) => {
                    const rfm = rfmMap.get(c.id)!;
                    return (
                       <tr key={i} className="hover:bg-primary-50/30 dark:hover:bg-primary-500/5 transition-colors group cursor-default">
                          <td className="px-8 py-6">
                             <p className="font-bold text-gray-900 dark:text-white text-sm group-hover:text-primary-600 transition-colors">{c.name}</p>
                             <p className="text-[10px] text-gray-400 font-medium">{c.email}</p>
                          </td>
                          <td className="px-8 py-6">
                             <span className={`px-4 py-1.5 rounded-xl text-[9px] font-black tracking-[0.1em] uppercase ${
                                rfm.stage.includes('ACTIVE') ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                                rfm.stage.includes('AT RISK') ? 'bg-rose-50 text-rose-600 border border-rose-100' :
                                'bg-primary-50 text-primary-600 border border-primary-100'
                             }`}>
                                {rfm.stage}
                             </span>
                          </td>
                          <td className="px-8 py-6">
                             <div className="flex gap-1.5">
                                {[1,2,3,4,5].map(dot => (
                                   <div key={dot} className={`w-2.5 h-1 rounded-full transition-all duration-500 ${dot <= rfm.total/3 ? 'bg-primary-600 scale-x-125' : 'bg-gray-100 dark:bg-dark-bg'}`} />
                                ))}
                             </div>
                          </td>
                          <td className="px-8 py-6 text-right font-display font-black text-sm text-gray-900 dark:text-white">
                             ${c.totalSpent.toLocaleString()}
                          </td>
                       </tr>
                    )
                 })}
                 {paginatedCustomers.length === 0 && (
                    <tr><td colSpan={4} className="px-8 py-20 text-center text-gray-400 italic">No matching client entities found.</td></tr>
                 )}
              </tbody>
           </table>
        </div>

        <div className="p-8 bg-gray-50/50 dark:bg-black/10 border-t border-gray-100 dark:border-dark-border flex items-center justify-between">
           <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
              Entity Index: <span className="text-gray-900 dark:text-white">{paginatedCustomers.length} on page {currentPage}</span>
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
