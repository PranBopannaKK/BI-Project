"use client";

import { useMemo } from "react";
import { FiTrendingUp, FiTrendingDown, FiAward, FiAlertCircle, FiActivity } from "react-icons/fi";

interface Sale {
  salesAmount: number;
  profit: number;
  date: string | Date;
  category: string;
  productName: string;
}

export default function AdvancedInsights({ sales }: { sales: Sale[] }) {
  const analysis = useMemo(() => {
    if (!sales || sales.length === 0) return null;

    const sortedSales = [...sales].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const latestDate = new Date(sortedSales[0].date);
    const currentMonth = latestDate.getMonth();
    const currentYear = latestDate.getFullYear();

    const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;

    const currentMonthSales = sales
      .filter(s => {
        const d = new Date(s.date);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      })
      .reduce((sum, s) => sum + s.salesAmount, 0);

    const prevMonthSales = sales
      .filter(s => {
        const d = new Date(s.date);
        return d.getMonth() === lastMonth && d.getFullYear() === lastMonthYear;
      })
      .reduce((sum, s) => sum + s.salesAmount, 0);

    const momGrowth = prevMonthSales > 0 
      ? ((currentMonthSales - prevMonthSales) / prevMonthSales) * 100 
      : 0;

    const insights = [];
    const recommendations = [];

    if (momGrowth > 10) {
      insights.push(`Strong Momentum: Sales jumped by ${momGrowth.toFixed(1)}% this month.`);
      recommendations.push("Capitalize on high demand by launching a limited-time upsell campaign.");
    } else if (momGrowth < -5) {
      insights.push(`Trend Warning: Sales dipped by ${Math.abs(momGrowth).toFixed(1)}% compared to last period.`);
      recommendations.push("Review product reviews and customer feedback to identify source of decline.");
    }

    const lossMakers = sales.filter(s => s.profit < 0);
    if (lossMakers.length > 0) {
      insights.push(`Asset Risk: ${lossMakers.length} unique products are underperforming with negative yields.`);
      recommendations.push("De-list or re-price loss-generating stock to protect overall margins.");
    }

    return { momGrowth, insights, recommendations };
  }, [sales]);

  if (!analysis) return null;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-card p-6 bg-gradient-to-br from-brand-600/10 to-purple-600/10 border-brand-500/20">
          <div className="flex items-center gap-3 mb-4">
            <FiActivity className="text-brand-500 w-6 h-6" />
            <h3 className="font-bold text-lg">Growth Analysis (MoM)</h3>
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-4xl font-black ${analysis.momGrowth >= 0 ? "text-emerald-500" : "text-red-500"}`}>
              {analysis.momGrowth >= 0 ? "+" : ""}{analysis.momGrowth.toFixed(1)}%
            </span>
            <span className="text-gray-500 text-sm">vs Prev. Month</span>
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center gap-3 mb-4">
            <FiAward className="text-amber-500 w-6 h-6" />
            <h3 className="font-bold text-lg">Strategic Insights</h3>
          </div>
          <ul className="space-y-3">
            {analysis.insights.map((ins, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300">
                <div className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 flex-shrink-0" />
                {ins}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="glass-card p-6 border-l-4 border-emerald-500 bg-emerald-500/5">
        <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
           <FiTrendingUp className="text-emerald-500" /> Business Recommendations
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {analysis.recommendations.map((rec, i) => (
            <div key={i} className="p-4 rounded-xl bg-white dark:bg-dark-card border border-emerald-100 dark:border-emerald-900/20 flex gap-3">
               <div className="text-emerald-500 mt-1 flex-shrink-0 font-bold">✓</div>
              <p className="text-sm font-medium">{rec}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
