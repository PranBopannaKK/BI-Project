"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { FiDollarSign, FiShoppingBag, FiBriefcase, FiPieChart, FiRefreshCcw, FiDownload } from "react-icons/fi";
import dynamic from "next/dynamic";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import KpiCard from "@/components/KpiCard";
import FilterBar from "@/components/FilterBar";
import toast from "react-hot-toast";

const ChartSkeleton = () => <div className="h-80 bg-gray-100 dark:bg-dark-border animate-pulse rounded-2xl" />;
const SalesLineChart = dynamic(() => import("@/components/charts/SalesLineChart"), { ssr: false, loading: ChartSkeleton });
const CategoryBarChart = dynamic(() => import("@/components/charts/CategoryBarChart"), { ssr: false, loading: ChartSkeleton });
const RegionPieChart = dynamic(() => import("@/components/charts/RegionPieChart"), { ssr: false, loading: ChartSkeleton });
import AdvancedInsights from "@/components/AdvancedInsights";

export default function Dashboard() {
  const [salesData, setSalesData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [polling, setPolling] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    category: "",
    region: "",
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchData = useCallback(async (isPolling = false) => {
    if (!isPolling) setLoading(true);
    else setPolling(true);

    try {
      const query = new URLSearchParams(filters).toString();
      const res = await fetch(`/api/sales?${query}`);
      const data = await res.json();
      if (res.ok) setSalesData(data);
    } catch {
      if (!isPolling) toast.error("Error fetching live analytics");
    } finally {
      setLoading(false);
      setPolling(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => fetchData(true), 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Calculations (Memoized for performance)
  const kpis = useMemo(() => {
    const totalSales = salesData.reduce((sum, item) => sum + item.salesAmount, 0);
    const totalProfit = salesData.reduce((sum, item) => sum + item.profit, 0);
    const totalOrders = salesData.length;
    const profitMargin = totalSales > 0 ? (totalProfit / totalSales) * 100 : 0;

    return [
      { title: "Total Revenue", value: `$${totalSales.toLocaleString()}`, icon: <FiDollarSign />, color: "blue" },
      { title: "Net Profit", value: `$${totalProfit.toLocaleString()}`, icon: <FiBriefcase />, color: "green" },
      { title: "Total Volume", value: totalOrders.toString(), icon: <FiShoppingBag />, color: "purple" },
      { title: "Profit Margin", value: `${profitMargin.toFixed(1)}%`, icon: <FiPieChart />, color: "orange" },
    ];
  }, [salesData]);

  const chartData = useMemo(() => {
    // Process chart data from salesData...
    const monthMap: Record<string, { sales: number; profit: number }> = {};
    salesData.forEach((item) => {
      const d = new Date(item.date);
      const m = d.toLocaleString("default", { month: "short" });
      if (!monthMap[m]) monthMap[m] = { sales: 0, profit: 0 };
      monthMap[m].sales += item.salesAmount;
      monthMap[m].profit += item.profit;
    });
    
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const salesTrend = months.filter(m => monthMap[m]).map(m => ({ month: m, ...monthMap[m] }));

    const categoryMap: Record<string, number> = {};
    salesData.forEach(s => categoryMap[s.category] = (categoryMap[s.category] || 0) + s.salesAmount);
    const categorySales = Object.entries(categoryMap).map(([category, sales]) => ({ category, sales }));

    const regionMap: Record<string, number> = {};
    salesData.forEach(s => regionMap[s.region] = (regionMap[s.region] || 0) + s.salesAmount);
    const regionSales = Object.entries(regionMap).map(([region, sales]) => ({ region, sales }));

    return { salesTrend, categorySales, regionSales };
  }, [salesData]);

  const exportPDF = useCallback(() => {
    const doc = new jsPDF();
    const ts = new Date().toLocaleString();

    doc.setFillColor(79, 70, 229);
    doc.rect(0, 0, 210, 40, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text("SALES ANALYTICS REPORT", 15, 18);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated: ${ts}`, 15, 28);
    doc.text(`Records: ${salesData.length}`, 15, 34);

    doc.setTextColor(30, 41, 59);
    autoTable(doc, {
      startY: 50,
      head: [["Metric", "Value"]],
      body: kpis.map(k => [k.title, k.value]),
      theme: "striped",
      headStyles: { fillColor: [79, 70, 229] },
    });

    const bodyStart = (doc as any).lastAutoTable.finalY + 10;
    autoTable(doc, {
      startY: bodyStart,
      head: [["Product", "Category", "Region", "Sales", "Profit"]],
      body: salesData.slice(0, 50).map(s => [
        s.productName,
        s.category,
        s.region,
        `$${s.salesAmount.toLocaleString()}`,
        `$${s.profit.toLocaleString()}`,
      ]),
      theme: "grid",
      headStyles: { fillColor: [79, 70, 229] },
      styles: { fontSize: 8 },
    });

    doc.save(`Sales_Report_${new Date().toISOString().split("T")[0]}.pdf`);
  }, [salesData, kpis]);

  const categories = Array.from(new Set(salesData.map((s) => s.category)));
  const regions = Array.from(new Set(salesData.map((s) => s.region)));

  if (!mounted || loading) return <DashboardSkeleton />;

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">
            Real-Time Analytics <span className="text-brand-500">Live</span>
          </h2>
          <p className="text-gray-500 dark:text-gray-400">Advanced Business Intelligence Dashboard</p>
        </div>
        <div className="flex items-center gap-3">
           {polling && <span className="flex items-center gap-2 text-xs font-bold text-brand-500 animate-pulse"><FiRefreshCcw className="animate-spin" /> Live Sync </span>}
           <button onClick={exportPDF} className="btn-secondary py-2 flex items-center gap-2"><FiDownload /> Export PDF Report</button>
        </div>
      </div>

      <FilterBar categories={categories} regions={regions} onFilter={setFilters} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpis.map((kpi, idx) => <KpiCard key={kpi.title} {...kpi} delay={idx * 100} />)}
      </div>

      {/* Advanced AI Insights Section */}
      <h3 className="text-xl font-bold border-l-4 border-brand-500 pl-4">Business Insights & Trends</h3>
      <AdvancedInsights sales={salesData} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <SalesLineChart data={chartData.salesTrend} />
        <CategoryBarChart data={chartData.categorySales} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <RegionPieChart data={chartData.regionSales} />
        <div className="lg:col-span-2 glass-card p-6">
          <h3 className="text-lg font-semibold mb-4">Latest Transactions</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Amt.</th>
                  <th>Region</th>
                  <th>Performance</th>
                </tr>
              </thead>
              <tbody>
                {salesData.slice(0, 6).map((sale) => (
                  <tr key={sale.id} className="text-xs">
                    <td className="font-bold">{sale.productName}</td>
                    <td className="font-medium text-brand-600">${sale.salesAmount.toLocaleString()}</td>
                    <td>{sale.region}</td>
                    <td>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${sale.profit >= 0 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"}`}>
                        {sale.profit >= 0 ? "PROFIT" : "LOSS"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="h-10 w-64 bg-gray-200 dark:bg-dark-border rounded-lg" />
      <div className="h-20 w-full bg-gray-200 dark:bg-dark-border rounded-2xl" />
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-32 bg-gray-200 dark:bg-dark-border rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="h-64 bg-gray-200 dark:bg-dark-border rounded-2xl" />
        <div className="h-64 bg-gray-200 dark:bg-dark-border rounded-2xl" />
      </div>
    </div>
  );
}
