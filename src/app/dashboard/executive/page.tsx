"use client";

import { useEffect, useState } from "react";
import { 
  FiActivity, FiTarget, FiTrendingUp, FiAlertCircle, FiShield, FiInfo, FiDollarSign, FiPieChart, FiCheckCircle, FiClock, FiCpu, FiDownload, FiFileText, FiRefreshCw
} from "react-icons/fi";
import KpiCard from "@/components/KpiCard";
import toast from "react-hot-toast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import dynamic from "next/dynamic";
import SkeletonCard from "@/components/SkeletonCard";
import html2canvas from "html2canvas";

// 🚀 PERFORMANCE: Progressive Rendering via Dynamic Imports
const SalesLineChart = dynamic(() => import("@/components/charts/SalesLineChart"), { 
  ssr: false,
  loading: () => <div className="h-[350px] w-full bg-gray-50 dark:bg-dark-bg animate-pulse rounded-3xl" />
});

export default function ExecutiveDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showLogic, setShowLogic] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  // 🧹 CACHE MANAGEMENT (Requirement #1-4)
  const handleClearCache = async () => {
    if (!confirm("Are you sure you want to purge the analytical memory? This will force a full database re-aggregation.")) return;
    
    setIsClearing(true);
    try {
      const res = await fetch("/api/cache/clear", { method: 'POST' });
      const result = await res.json();
      if (result.success) {
        toast.success(result.message);
        fetchData(false); 
      }
    } catch (err) {
      toast.error("Cache clearance failed.");
    } finally {
      setIsClearing(false);
    }
  };

  const fetchData = (useCache: boolean = true) => {
    setLoading(true);
    fetch(`/api/analytics/executive?cache=${useCache}`)
      .then(res => res.json())
      .then(data => {
        if (!data.error) setData(data);
      })
      .catch(() => toast.error("Performance BI API Failure."))
      .finally(() => setLoading(false));
  };

  // 📂 MULTI-FORMAT EXPORTS (Requirement #3)
  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `EBIS_Snapshot_${Date.now()}.json`;
    link.click();
    toast.success("JSON Snapshot Exported.");
  };

  const handleExportCSV = () => {
    const headers = "Metric,Value,Status\n";
    const kpis = [
      `Aggregated BI Revenue,$${data.kpis.totalRev},ACTIVE`,
      `Net Profit Yield,$${data.kpis.totalProf},STABLE`,
      `Operational Margin,${data.kpis.margin.toFixed(2)}%,OPTIMIZED`,
      `Record Volume,${data.kpis.recordCount},VERIFIED`
    ].join("\n");
    const blob = new Blob([headers + kpis], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `EBIS_Financials_${Date.now()}.csv`;
    link.click();
    toast.success("CSV Summary Exported.");
  };

  // 📄 PROFESSIONAL PDF GENERATOR (Requirement #3-#7)
  const handleExportPDF = async () => {
    if (!data) return;
    setIsExporting(true);
    
    try {
      const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
      const margin = 20;
      const pageWidth = 210;
      const reportId = `EBIS-X-${Math.random().toString(36).substring(7).toUpperCase()}`;
      let currentY = 0;

      // 🎨 Section: Enterprise Header
      doc.setFillColor(15, 23, 42); 
      doc.rect(0, 0, pageWidth, 45, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(26);
      doc.setFont("helvetica", "bold");
      doc.text("ELITE BI SUITE", margin, 20);
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text("EXECUTIVE PERFORMANCE & STRATEGIC INSIGHTS REPORT", margin, 28);
      doc.text(`Report ID: ${reportId}`, margin, 34);
      doc.text(`Dataset: ${data.kpis.recordCount.toLocaleString()} Verified Records`, margin, 39);

      currentY = 60;

      // 📑 SECTION 1: EXECUTIVE SUMMARY
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("1. EXECUTIVE SUMMARY", margin, currentY);
      currentY += 10;

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      const summary = `This verified report evaluates an enterprise dataset of ${data.kpis.recordCount.toLocaleString()} SKU transactions. The current operational margin is stable at ${data.kpis.margin.toFixed(1)}%. Revenue momentum is currently ${data.forecast.growth >= 0 ? "UP" : "DOWN"} with a ${(data.forecast.accuracy.rSquared * 100).toFixed(1)}% model fidelity score.`;
      const splitSummary = doc.splitTextToSize(summary, pageWidth - (margin * 2));
      doc.text(splitSummary, margin, currentY);
      currentY += (splitSummary.length * 5) + 10;

      // 💰 SECTION 2: FINANCIAL PERFORMANCE
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("2. CORE FINANCIAL METRICS", margin, currentY);
      
      autoTable(doc, {
        startY: currentY + 5,
        margin: { left: margin, right: margin },
        head: [['Metric Definition', 'Current Cumulative', 'Operational Status']],
        body: [
          ['Aggregated BI Revenue', `$${data.kpis.totalRev.toLocaleString()}`, 'ACTIVE'],
          ['Net Profit Yield', `$${data.kpis.totalProf.toLocaleString()}`, 'STABLE'],
          ['Operational Margin', `${data.kpis.margin.toFixed(2)}%`, data.kpis.margin > 20 ? 'HIGH' : 'STANDARD'],
          ['Record Volume', `${data.kpis.recordCount.toLocaleString()} SKU Sales`, 'VERIFIED'],
        ],
        theme: 'grid',
        headStyles: { fillColor: [79, 70, 229], fontSize: 10 },
        styles: { fontSize: 9, cellPadding: 4 }
      });
      currentY = (doc as any).lastAutoTable.finalY + 15;

      // 📸 CHART INTEGRATION (High DPI Scale: 2)
      const chartElement = document.getElementById('sales-trend-chart');
      if (chartElement) {
        doc.setFontSize(16);
        doc.setFont("helvetica", "bold");
        doc.text("3. VISUAL PERFORMANCE TRENDS", margin, currentY);
        currentY += 5;
        
        const canvas = await html2canvas(chartElement, { 
          scale: 3, 
          useCORS: true, 
          backgroundColor: "#ffffff",
          logging: false 
        });
        const imgData = canvas.toDataURL('image/png', 1.0);
        const imgWidth = pageWidth - (margin * 2);
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        doc.addImage(imgData, 'PNG', margin, currentY, imgWidth, imgHeight, undefined, 'FAST');
        currentY += imgHeight + 25;
      }

      // 📈 SECTION 4: MOMENTUM FORECAST
      if (currentY > 220) { doc.addPage(); currentY = 20; }
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("4. STRATEGIC MOMENTUM FORECAST", margin, currentY);
      currentY += 12;
      doc.setFontSize(11);
      doc.setTextColor(79, 70, 229);
      doc.text(`PROJECTED NEXT PERIOD REVENUE: $${data.forecast.predicted.toLocaleString()}`, margin, currentY);
      currentY += 8;
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Expected Growth Variance: ${data.forecast.growth.toFixed(1)}%`, margin, currentY);

      // ⚠️ SECTION 5: RISK AUDIT
      currentY += 25;
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("5. RISK & ANOMALY ANALYSIS", margin, currentY);
      
      const anomalyBody = data.anomalies.list.map((a: any) => [
        a.date,
        a.type,
        `${a.zScore.toFixed(2)} Sigma Severity`,
        `$${a.sales.toLocaleString()}`
      ]);

      autoTable(doc, {
        startY: currentY + 8,
        margin: { left: margin, right: margin },
        head: [['Time Window', 'Variance Type', 'Severity Scope', 'Impact Value']],
        body: anomalyBody.length > 0 ? anomalyBody : [['-', 'NO ANOMALIES DETECTED', '-', '-']],
        theme: 'striped',
        headStyles: { fillColor: [225, 29, 72] }
      });

      // 🏷️ Footer
      const pageCount = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(`EBIS Enterprise Edition - Confidential Report ID: ${reportId} - Page ${i} of ${pageCount}`, pageWidth / 2, 287, { align: 'center' });
      }

      doc.save(`${reportId}_Executive_Report.pdf`);
      toast.success("Professional BI Report Generated.");
    } catch (err) {
      console.error(err);
      toast.error("Professional PDF Engine Error.");
    } finally {
      setIsExporting(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse">
      {[1, 2, 3, 4].map(i => <SkeletonCard key={i} />)}
    </div>
  );

  if (!data) return (
    <div className="p-20 text-center bg-white dark:bg-dark-card rounded-3xl border border-dashed border-gray-200 dark:border-dark-border">
      <FiActivity className="w-12 h-12 mx-auto text-gray-300 mb-4" />
      <h2 className="text-xl font-bold text-gray-900 dark:text-white">No BI Data Found</h2>
      <p className="text-gray-500 mt-1">Start by uploading a CSV to populate your dashboards.</p>
    </div>
  );

  return (
    <div className="space-y-10 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
           <div className="flex items-center gap-2 mb-1">
             <FiShield className="text-primary-600 text-xs" />
             <span className="text-[10px] font-black text-primary-600 uppercase tracking-[0.3em]">Operational Command</span>
           </div>
           <h1 className="text-4xl font-display font-black tracking-tight text-gray-900 dark:text-white">
             Executive <span className="text-primary-600">Overview</span>
           </h1>
           <p className="text-gray-500 font-medium text-sm mt-1">Real-time intelligence and server-side model evaluation.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {/* 🔍 CACHE STATUS BADGE */}
          <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${
            data.observability?.cached 
              ? "bg-amber-50 dark:bg-amber-500/10 border-amber-100 dark:border-amber-500/20 text-amber-600" 
              : "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-100 dark:border-emerald-500/20 text-emerald-600"
          }`}>
            <FiCpu className="text-sm" />
            <span className="text-[11px] font-bold uppercase tracking-widest">
              {data.observability?.cached ? "Legacy (Cached)" : "Live (Real-time)"}
            </span>
          </div>

          <div className="flex items-center gap-2 px-4 py-2 bg-brand-50 dark:bg-brand-500/10 rounded-xl border border-brand-100 dark:border-brand-500/20">
            <FiClock className="text-brand-600 text-sm" />
            <span className="text-[11px] font-bold text-brand-600 uppercase tracking-widest">{data.observability?.latencyMs}ms</span>
          </div>

          <button 
            onClick={handleClearCache}
            disabled={isClearing}
            className="flex items-center gap-2 px-6 py-2.5 bg-rose-600 text-white rounded-xl text-[11px] font-black uppercase tracking-widest transition-all shadow-lg shadow-rose-500/20 hover:bg-rose-700 active:scale-95 disabled:opacity-50"
          >
            <FiRefreshCw className={`text-sm ${isClearing ? "animate-spin" : ""}`} />
            Purge Cache
          </button>

          <button 
            onClick={handleExportPDF}
            disabled={isExporting}
            className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-xl text-[11px] font-black uppercase tracking-widest transition-all shadow-lg shadow-primary-500/20 hover:bg-primary-700 active:scale-95 disabled:opacity-50"
          >
            {isExporting ? <FiActivity className="animate-spin text-sm" /> : <FiDownload className="text-sm" />}
            PDF Report
          </button>

          <button 
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-6 py-2.5 bg-white dark:bg-dark-bg text-gray-600 border border-gray-100 dark:border-dark-border rounded-xl text-[11px] font-black uppercase tracking-widest hover:border-primary-500 transition-all shadow-soft"
          >
            <FiFileText className="text-sm" /> CSV
          </button>

          <button 
            onClick={handleExportJSON}
            className="flex items-center gap-2 px-6 py-2.5 bg-white dark:bg-dark-bg text-gray-600 border border-gray-100 dark:border-dark-border rounded-xl text-[11px] font-black uppercase tracking-widest hover:border-primary-500 transition-all shadow-soft"
          >
            <FiCpu className="text-sm" /> JSON
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard title="Total BI Revenue" value={`$${data.kpis.totalRev.toLocaleString()}`} icon={<FiDollarSign className="w-5 h-5" />} color="indigo" change={12.5} />
        <KpiCard title="Net Aggregated Margin" value={`${data.kpis.margin.toFixed(1)}%`} icon={<FiPieChart className="w-5 h-5" />} color="sky" change={-2.1} />
        <KpiCard title="Strategic Yield" value={`$${data.kpis.totalProf.toLocaleString()}`} icon={<FiShield className="w-5 h-5" />} color="emerald" change={8.4} />
        <div className="bg-white dark:bg-dark-card p-6 rounded-2xl border border-gray-100 dark:border-dark-border shadow-soft flex flex-col justify-center">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Model Fidelity</span>
            <span className="text-xs font-bold text-primary-600">R² {data.forecast.accuracy?.rSquared.toFixed(3)}</span>
          </div>
          <div className="w-full bg-gray-100 dark:bg-dark-bg h-2 rounded-full overflow-hidden mb-2">
            <div className="bg-primary-600 h-full transition-all duration-1000" style={{ width: `${(data.forecast.accuracy?.rSquared || 0) * 100}%` }} />
          </div>
          <p className="text-[10px] text-gray-400 font-medium">MAE: ${data.forecast.accuracy?.mae.toLocaleString()}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         <div className="lg:col-span-2 bg-white dark:bg-dark-card p-8 rounded-3xl border border-gray-100 dark:border-dark-border shadow-soft relative overflow-hidden">
            <div className="flex justify-between items-start mb-10">
               <div>
                  <h3 className="text-lg font-display font-black text-gray-900 dark:text-white uppercase tracking-widest">Revenue Momentum</h3>
                  <p className="text-gray-400 text-xs font-bold mt-1">OLS Linear Regression Forecast</p>
               </div>
               <div className="text-right">
                  <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Estimated Next Period</p>
                  <p className="text-4xl font-display font-black text-primary-600 tracking-tighter">
                    ${data.forecast.predicted.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </p>
               </div>
            </div>
            <div className="h-[350px]">
               <SalesLineChart data={data.trend} />
            </div>
         </div>

         <div className="bg-white dark:bg-dark-card p-8 rounded-3xl border border-gray-100 dark:border-dark-border shadow-soft">
            <div className="flex justify-between items-center mb-8">
               <h3 className="text-lg font-display font-black text-gray-900 dark:text-white flex items-center gap-2 uppercase tracking-widest">
                 <FiAlertCircle className="text-rose-500" /> Risk Audit
               </h3>
               <span className="text-[10px] font-black px-4 py-1.5 bg-rose-50 dark:bg-rose-500/10 text-rose-500 rounded-full tracking-[0.2em]">{data.anomalies.list.length} ALERT(S)</span>
            </div>
            <div className="space-y-4">
               {data.anomalies.list.map((anom: any, i: number) => (
                  <div key={i} className="p-5 rounded-2xl bg-gray-50 dark:bg-dark-bg border border-gray-100 dark:border-dark-border hover:border-rose-200 dark:hover:border-rose-500/30 transition-all shadow-sm">
                     <div className="flex justify-between items-start mb-2">
                        <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest italic">{anom.zScore.toFixed(2)}σ Severity</p>
                        <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-rose-500 text-white rounded-md tracking-widest">{anom.type}</span>
                     </div>
                     <p className="font-bold text-gray-900 dark:text-white text-sm">Abnormal behavior on {anom.date}</p>
                  </div>
               ))}
               {data.anomalies.list.length === 0 && (
                  <div className="py-24 text-center opacity-30">
                     <FiCheckCircle className="w-12 h-12 mx-auto text-emerald-500" />
                     <p className="text-xs font-black uppercase mt-4 tracking-widest">No Active Risks</p>
                  </div>
               )}
            </div>
         </div>
      </div>
    </div>
  );
}
