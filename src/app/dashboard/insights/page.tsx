"use client";

import { useEffect, useState, useMemo } from "react";
import { FiTrendingUp, FiTrendingDown, FiAward, FiAlertCircle, FiSettings, FiGlobe, FiTarget, FiDownload, FiBarChart2 } from "react-icons/fi";
import toast from "react-hot-toast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function InsightsPage() {
  const [sales, setSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch("/api/sales");
        const data = await res.json();
        if (res.ok) setSales(data);
      } catch {
        toast.error("Failed to fetch data for insights");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const insights = useMemo(() => {
    console.log(`[Elite BI Insights] Processing ${sales.length} records for dynamic findings.`);

    const productSales: Record<string, number> = {};
    const categoryProfit: Record<string, number> = {};
    const monthlySales: Record<string, number> = {};
    const regionSales: Record<string, number> = {};
    const lossProducts: any[] = [];

    sales.forEach(s => {
      const salesAmt = Number(s.salesAmount || 0);
      const costPx = Number(s.costPrice || 0);
      const profit = salesAmt - costPx;

      // Product grouping
      productSales[s.productName] = (productSales[s.productName] || 0) + salesAmt;

      // Category profit grouping (Force-calculated)
      categoryProfit[s.category] = (categoryProfit[s.category] || 0) + profit;

      // Monthly grouping
      const date = new Date(s.date);
      const monthYear = date.toLocaleString("default", { month: "long", year: "numeric" });
      monthlySales[monthYear] = (monthlySales[monthYear] || 0) + salesAmt;

      // Region grouping
      regionSales[s.region] = (regionSales[s.region] || 0) + salesAmt;

      // Loss identification
      if (profit < 0) {
        lossProducts.push({ ...s, profit });
      }
    });

    const bestProduct = Object.entries(productSales).reduce((a, b) => a[1] > b[1] ? a : b);
    const bestCategory = Object.entries(categoryProfit).reduce((a, b) => a[1] > b[1] ? a : b);
    const bestMonth = Object.entries(monthlySales).reduce((a, b) => a[1] > b[1] ? a : b);
    const bestRegion = Object.entries(regionSales).reduce((a, b) => a[1] > b[1] ? a : b);

    return { bestProduct, bestCategory, bestMonth, lossProducts, bestRegion };
  }, [sales]);

  const handleExportPDF = () => {
    if (!insights) return;
    setIsExporting(true);
    
    try {
      const doc = new jsPDF();
      const timestamp = new Date().toLocaleString();

      doc.setFillColor(79, 70, 229); // Indigo 600
      doc.rect(0, 0, 210, 40, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.setFont("helvetica", "bold");
      doc.text("STRATEGIC INSIGHTS REPORT", 15, 18);
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text("ELITE BUSINESS INTELLIGENCE - DATA ANALYSIS SUMMARY", 15, 25);
      doc.text(`Generated: ${timestamp}`, 15, 32);

      doc.setTextColor(30, 41, 59);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("1. PERFORMANCE CHAMPIONS", 15, 55);
      
      autoTable(doc, {
        startY: 60,
        head: [['Metric Category', 'Top Entity', 'Value Performance']],
        body: [
          ['Best Selling Product', insights.bestProduct[0], `$${(insights.bestProduct[1] || 0).toLocaleString()}`],
          ['Most Profitable Category', insights.bestCategory[0], `$${(insights.bestCategory[1] || 0).toLocaleString()}`],
          ['Peak Sales Period', insights.bestMonth[0], `$${(insights.bestMonth[1] || 0).toLocaleString()}`],
          ['Market Leader Region', insights.bestRegion[0], `$${(insights.bestRegion[1] || 0).toLocaleString()}`],
        ],
        theme: 'striped',
        headStyles: { fillColor: [79, 70, 229] }
      });

      if (insights.lossProducts.length > 0) {
        const nextY = (doc as any).lastAutoTable?.finalY || 120;
        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text("2. OPERATIONAL RISK (NEGATIVE MARGINS)", 15, nextY);
        
        const lossData = insights.lossProducts.slice(0, 10).map((p: any) => [
          p.productName,
          p.category,
          p.region,
          `-$${Math.abs(p.profit).toLocaleString()}`
        ]);

        autoTable(doc, {
          startY: nextY + 5,
          head: [['Product', 'Category', 'Region', 'Net Loss']],
          body: lossData,
          theme: 'grid',
          headStyles: { fillColor: [225, 29, 72] }
        });
      }

      doc.save(`Elite_BI_Insights_Report_${new Date().toISOString().split('T')[0]}.pdf`);
      toast.success("Strategic Report Generated.");
    } catch (err) {
      toast.error("Export engine failure.");
    } finally {
      setIsExporting(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
        <p className="text-sm font-display font-bold text-primary-600 tracking-widest uppercase">Harvesting Intelligence...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-10 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
           <div className="flex items-center gap-2 mb-1">
             <FiBarChart2 className="text-primary-600 text-xs" />
             <span className="text-[10px] font-black text-primary-600 uppercase tracking-[0.3em]">Data Science Portal</span>
           </div>
           <h1 className="text-4xl font-display font-black tracking-tight text-gray-900 dark:text-white">
             Dynamic <span className="text-primary-600">Insights</span>
           </h1>
           <p className="text-gray-500 font-medium text-sm mt-1">Cross-matrix analysis of historical transaction behavior.</p>
        </div>
        
        <button 
          onClick={handleExportPDF}
          disabled={isExporting}
          className="flex items-center gap-4 px-8 py-3.5 bg-gray-900 dark:bg-dark-bg text-white rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] shadow-soft hover:bg-black active:scale-95 transition-all disabled:opacity-50"
        >
          {isExporting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <FiDownload className="text-sm" />}
          Export Strategic Report
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-dark-card p-8 rounded-3xl border border-gray-100 dark:border-dark-border shadow-soft group hover:border-primary-200 transition-all">
           <div className="w-12 h-12 rounded-2xl bg-primary-50 dark:bg-primary-500/10 text-primary-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <FiAward className="w-6 h-6" />
           </div>
           <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Market Champion</p>
           <h3 className="text-xl font-display font-black text-gray-900 dark:text-white leading-tight mb-4">{insights?.bestProduct[0]}</h3>
           <p className="text-xs text-primary-600 font-bold uppercase tracking-widest">${insights?.bestProduct[1].toLocaleString()} Revenue</p>
        </div>

        <div className="bg-white dark:bg-dark-card p-8 rounded-3xl border border-gray-100 dark:border-dark-border shadow-soft group hover:border-emerald-200 transition-all">
           <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <FiTrendingUp className="w-6 h-6" />
           </div>
           <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Profit Stronghold</p>
           <h3 className="text-xl font-display font-black text-gray-900 dark:text-white leading-tight mb-4">{insights?.bestCategory[0]}</h3>
           <p className="text-xs text-emerald-600 font-bold uppercase tracking-widest">${insights?.bestCategory[1].toLocaleString()} Net</p>
        </div>

        <div className="bg-white dark:bg-dark-card p-8 rounded-3xl border border-gray-100 dark:border-dark-border shadow-soft group hover:border-purple-200 transition-all">
           <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-500/10 text-purple-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <FiTarget className="w-6 h-6" />
           </div>
           <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Peak Sales Period</p>
           <h3 className="text-xl font-display font-black text-gray-900 dark:text-white leading-tight mb-4">{insights?.bestMonth[0]}</h3>
           <p className="text-xs text-purple-600 font-bold uppercase tracking-widest">Revenue Alpha</p>
        </div>

        <div className="bg-white dark:bg-dark-card p-8 rounded-3xl border border-gray-100 dark:border-dark-border shadow-soft group hover:border-cyan-200 transition-all">
           <div className="w-12 h-12 rounded-2xl bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <FiGlobe className="w-6 h-6" />
           </div>
           <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Dominant Region</p>
           <h3 className="text-xl font-display font-black text-gray-900 dark:text-white leading-tight mb-4">{insights?.bestRegion[0]}</h3>
           <p className="text-xs text-cyan-600 font-bold uppercase tracking-widest">Market Saturation</p>
        </div>
      </div>

      <div className="bg-white dark:bg-dark-card p-10 rounded-3xl border border-gray-100 dark:border-dark-border shadow-soft relative overflow-hidden">
        <div className="absolute top-0 right-0 p-10 hidden lg:block opacity-[0.03]">
           <FiAlertCircle className="w-64 h-64" />
        </div>
        
        <div className="flex items-center gap-4 mb-8">
           <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <FiAlertCircle className="w-6 h-6" />
           </div>
           <div>
              <h3 className="text-lg font-display font-black text-gray-900 dark:text-white uppercase tracking-widest">Margin Dilution Watchlist</h3>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] mt-1">High-risk SKU mapping based on negative profit yield</p>
           </div>
        </div>

        {insights?.lossProducts && insights.lossProducts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {insights.lossProducts.slice(0, 6).map((p: any) => (
              <div key={p.id} className="p-6 rounded-2xl bg-gray-50 dark:bg-dark-bg border border-gray-100 dark:border-dark-border flex justify-between items-center group hover:border-rose-200 transition-all">
                <div>
                   <p className="font-bold text-gray-900 dark:text-white text-sm">{p.productName}</p>
                   <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">{p.region}</p>
                </div>
                <span className="text-sm font-black text-rose-500">-${Math.abs(p.profit).toLocaleString()}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-20 text-center">
             <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto mb-6">
                <FiAward className="w-8 h-8" />
             </div>
             <p className="text-sm font-bold text-emerald-600 uppercase tracking-widest">Strategic Integrity Verified: No Margin Dilution Detected</p>
          </div>
        )}
      </div>
    </div>
  );
}
