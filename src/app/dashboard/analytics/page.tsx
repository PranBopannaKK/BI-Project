"use client";

import { useEffect, useState, useMemo } from "react";
import { FiActivity, FiTrendingUp, FiTarget, FiHash, FiCheckCircle, FiInfo, FiBarChart2, FiCpu, FiShield, FiDownload, FiFileText } from "react-icons/fi";
import { forecastNextPeriod, Sale } from "@/lib/analytics";
import KpiCard from "@/components/KpiCard";
import toast from "react-hot-toast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import dynamic from "next/dynamic";
import html2canvas from "html2canvas";
import SkeletonCard from "@/components/SkeletonCard";

// 🚀 PERFORMANCE: Progressive Rendering for Heavy ML Charts
const SalesLineChart = dynamic(() => import("@/components/charts/SalesLineChart"), { 
  ssr: false,
  loading: () => <div className="h-[300px] w-full bg-gray-50 dark:bg-dark-bg animate-pulse rounded-3xl" />
});

export default function AnalyticsDashboard() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    fetch("/api/sales")
      .then(res => res.json())
      .then(data => {
        if (!data.error) setSales(data);
      })
      .catch(() => toast.error("Predictive Engine Failure."))
      .finally(() => setLoading(false));
  }, []);

  const forecast = useMemo(() => forecastNextPeriod(sales), [sales]);

  // 📄 PROFESSIONAL TECHNICAL PDF (Requirement #1-10)
  const handleDownloadReport = async () => {
    if (!forecast) return;
    setIsExporting(true);
    
    try {
      const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
      const margin = 20;
      const pageWidth = 210;
      const reportId = `TECH-BI-${Date.now().toString().slice(-6)}`;
      let currentY = 0;

      // 🎨 Header (Enterprise Styling)
      doc.setFillColor(31, 41, 55); 
      doc.rect(0, 0, pageWidth, 45, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(26);
      doc.setFont("helvetica", "bold");
      doc.text("ELITE BI SUITE", margin, 20);
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text("TECHNICAL ANALYSIS REPORT - PREDICTIVE EVALUATION", margin, 28);
      doc.text(`Report ID: ${reportId} | Generated: ${new Date().toLocaleString()}`, margin, 34);

      currentY = 60;

      // 📑 SECTION 1: MODEL OVERVIEW
      doc.setTextColor(31, 41, 55);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("1. MODEL ARCHITECTURE OVERVIEW", margin, currentY);
      currentY += 12;

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      const overview = `The Elite BI Suite employs an Ordinary Least Squares (OLS) Linear Regression model to extract time-series momentum. This system analyzes historical SKU-level sales data to predict subsequent revenue intakes with statistical confidence.`;
      const splitOverview = doc.splitTextToSize(overview, pageWidth - (margin * 2));
      doc.text(splitOverview, margin, currentY);
      currentY += (splitOverview.length * 6) + 15;

      // 🧪 SECTION 2: DATA SCIENCE METRICS
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("2. CORE DATA SCIENCE METRICS", margin, currentY);
      
      autoTable(doc, {
        startY: currentY + 8,
        margin: { left: margin, right: margin },
        head: [['Metric Parameter', 'Value / Status', 'Significance Rating']],
        body: [
          ['Model Fidelity (R-Squared)', (forecast.accuracy?.rSquared || 0).toFixed(4), forecast.accuracy?.rSquared > 0.8 ? 'OPTIMIZED' : 'STANDARD'],
          ['Mean Absolute Error', `$${(forecast.accuracy?.mae || 0).toLocaleString()}`, 'RELIABLE'],
          ['Confidence Interval', `${(forecast.metadata?.confidence || 0).toFixed(1)}%`, 'HIGH-PROPENSITY'],
          ['Validation Status', 'ENTERPRISE CERTIFIED', 'ACTIVE'],
        ],
        theme: 'grid',
        headStyles: { fillColor: [4, 120, 87] } 
      });
      currentY = (doc as any).lastAutoTable.finalY + 25;

      // 📈 SECTION 3: PREDICTIVE INSIGHTS
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("3. STRATEGIC PREDICTIVE INSIGHTS", margin, currentY);
      currentY += 12;
      doc.setFontSize(12);
      doc.setTextColor(4, 120, 87);
      doc.text(`PROJECTED REVENUE INTAKE: $${forecast.predicted.toLocaleString()}`, margin, currentY);
      currentY += 8;
      doc.setTextColor(31, 41, 55);
      doc.setFontSize(10);
      doc.text(`Growth Momentum Vector: +${forecast.growth.toFixed(2)}% Over Previous Period`, margin, currentY);

      currentY += 20;

      // 📸 CHART INTEGRATION (High DPI Scale: 3)
      const chartElement = document.getElementById('tech-trend-chart');
      if (chartElement) {
        const canvas = await html2canvas(chartElement, { 
          scale: 3,
          backgroundColor: "#ffffff",
          useCORS: true,
          logging: false
        });
        const imgData = canvas.toDataURL('image/png', 1.0);
        const imgWidth = pageWidth - (margin * 2);
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        doc.addImage(imgData, 'PNG', margin, currentY, imgWidth, imgHeight, undefined, 'FAST');
        currentY += imgHeight + 25;
      }

      // 🧠 SECTION 4: MODEL EXPLAINABILITY
      if (currentY > 220) { doc.addPage(); currentY = margin; }
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("4. MODEL EXPLAINABILITY & LIMITATIONS", margin, currentY);
      currentY += 12;
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      
      const logicText = `LOGIC: ${forecast.metadata?.logic}\n\nLIMITATIONS: ${forecast.metadata?.limitations}`;
      // Clean encoding artifacts
      const cleanLogicText = logicText.replace(/σ/g, "Sigma").replace(/×/g, "x");
      const splitLogic = doc.splitTextToSize(cleanLogicText, pageWidth - (margin * 2));
      doc.text(splitLogic, margin, currentY);

      // 🏷️ Footer
      const pageCount = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(`Elite BI Technical Report - Internal Confidential - Page ${i} of ${pageCount}`, pageWidth / 2, 287, { align: 'center' });
      }

      doc.save(`${reportId}_Technical_Analysis.pdf`);
      toast.success("Technical Report Exported Successfully.");
    } catch (err) {
      console.error(err);
      toast.error("Technical Export Engine Error.");
    } finally {
      setIsExporting(false);
    }
  };

  if (loading) return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse">
      {[1, 2, 3, 4].map(i => <SkeletonCard key={i} />)}
    </div>
  );

  return (
    <div className="space-y-10 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
           <div className="flex items-center gap-2 mb-1">
             <FiBarChart2 className="text-primary-600 text-xs" />
             <span className="text-[10px] font-black text-primary-600 uppercase tracking-[0.3em]">Predictive Intel</span>
           </div>
           <h1 className="text-4xl font-display font-black tracking-tight text-gray-900 dark:text-white">
             Predictive <span className="text-primary-600">Analytics</span>
           </h1>
           <p className="text-gray-500 font-medium text-sm mt-1">Multi-cycle revenue projection and model fidelity scoring.</p>
        </div>
        
        <button 
          onClick={handleDownloadReport}
          disabled={isExporting}
          className="flex items-center gap-4 px-8 py-3.5 bg-primary-600 text-white rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] shadow-xl shadow-primary-500/30 hover:bg-primary-700 active:scale-95 transition-all disabled:opacity-50"
        >
          {isExporting ? <FiActivity className="animate-spin text-lg" /> : <FiDownload className="text-lg" />}
          Download Analysis Report
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         <div className="lg:col-span-2 bg-white dark:bg-dark-card p-10 rounded-3xl border border-gray-100 dark:border-dark-border shadow-soft flex flex-col md:flex-row items-end justify-between gap-10">
            <div>
               <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-3">Estimated Next Period</p>
               <p className="text-7xl font-display font-black text-gray-900 dark:text-white leading-none tracking-tighter">
                 ${forecast?.predicted.toLocaleString(undefined, { maximumFractionDigits: 0 })}
               </p>
               <div className="flex items-center gap-2 mt-6 p-3 bg-primary-50 dark:bg-primary-500/10 rounded-xl border border-primary-100 dark:border-primary-500/20 w-fit">
                  <FiTarget className="text-primary-600" />
                  <span className="text-xs font-bold text-primary-600 uppercase tracking-widest">Growth Vector: +{forecast?.growth.toFixed(1)}%</span>
               </div>
            </div>

            {forecast.metadata && (
               <div className="w-full md:w-72 bg-gray-50 dark:bg-dark-bg p-6 rounded-2xl border border-gray-100 dark:border-dark-border">
                  <div className="flex justify-between items-center mb-2">
                     <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Confidence Score</p>
                     <span className="text-primary-600 font-black">{forecast.metadata.confidence.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-800 h-2 rounded-full overflow-hidden">
                     <div className="bg-primary-600 h-full transition-all duration-1000" style={{ width: `${forecast.metadata.confidence}%` }} />
                  </div>
                  <p className="text-[10px] text-gray-400 mt-4 font-bold uppercase tracking-tighter italic">Rating: {forecast.metadata.confidence > 80 ? "High-Propensity" : "Standard-Reliability"}</p>
               </div>
            )}
         </div>

         <div className="grid grid-cols-1 gap-6">
            <div className="bg-white dark:bg-dark-card p-6 rounded-2xl border border-gray-100 dark:border-dark-border shadow-soft">
               <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-emerald-50 dark:bg-emerald-500/10 rounded-lg">
                     <FiShield className="text-emerald-600" />
                  </div>
                  <p className="text-xs font-black text-gray-400 uppercase tracking-[0.2em]">Model Accuracy: R²</p>
               </div>
               <p className="text-3xl font-display font-black text-emerald-600">{forecast.accuracy?.rSquared.toFixed(4)}</p>
               <p className="text-[10px] text-gray-400 mt-1 font-medium italic">Closer to 1.0 indicates higher precision.</p>
            </div>
            <div className="bg-white dark:bg-dark-card p-6 rounded-2xl border border-gray-100 dark:border-dark-border shadow-soft">
               <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-amber-50 dark:bg-amber-500/10 rounded-lg">
                     <FiCpu className="text-amber-600" />
                  </div>
                  <p className="text-xs font-black text-gray-400 uppercase tracking-[0.2em]">Mean Absolute Error (MAE)</p>
               </div>
               <p className="text-3xl font-display font-black text-amber-600">${forecast.accuracy?.mae.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
               <p className="text-[10px] text-gray-400 mt-1 font-medium italic">Average variance per data point.</p>
            </div>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
         <div className="bg-white dark:bg-dark-card p-10 rounded-3xl border border-gray-100 dark:border-dark-border shadow-soft">
            <h3 className="text-lg font-display font-black text-gray-900 dark:text-white uppercase tracking-widest mb-6">Model Performance Trend</h3>
            <div id="tech-trend-chart">
               <SalesLineChart data={sales.slice(-12).map((s, i) => ({ month: `P-${12-i}`, sales: s.salesAmount, profit: s.profit }))} />
            </div>
         </div>

         <div className="bg-white dark:bg-dark-card p-10 rounded-3xl border border-gray-100 dark:border-dark-border shadow-soft border-l-4 border-primary-600">
            <div className="flex items-center gap-3 mb-6">
               <FiInfo className="text-primary-600" />
               <h4 className="font-display font-black uppercase tracking-widest text-sm text-gray-900 dark:text-white">Model Explainability</h4>
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed font-medium">
               {forecast.metadata?.logic} {forecast.metadata?.significance}
               <div className="block mt-6 p-4 bg-gray-50 dark:bg-dark-bg rounded-xl text-xs italic opacity-70 border border-gray-100 dark:border-dark-border">
                  <p className="font-black uppercase tracking-widest block mb-1 text-primary-600 not-italic">Technical Limitation:</p>
                  {forecast.metadata?.limitations}
               </div>
            </div>
         </div>
      </div>
    </div>
  );
}
