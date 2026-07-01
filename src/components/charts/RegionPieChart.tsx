"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface DataPoint {
  region: string;
  sales: number;
}

const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316"];

export default function RegionPieChart({ data }: { data: DataPoint[] }) {
  const total = data.reduce((sum, d) => sum + d.sales, 0);

  return (
    <div className="chart-container">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
        Region-wise Sales
      </h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
        Geographic revenue distribution
      </p>
      <ResponsiveContainer width="100%" height={320}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={70}
            outerRadius={120}
            paddingAngle={3}
            dataKey="sales"
            nameKey="region"
            stroke="none"
          >
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: "rgba(15, 15, 26, 0.9)",
              border: "1px solid rgba(99, 102, 241, 0.3)",
              borderRadius: "12px",
              color: "#fff",
            }}
            formatter={(value: number) => [
              `$${value.toLocaleString()} (${((value / total) * 100).toFixed(1)}%)`,
              "Sales",
            ]}
          />
          <Legend
            verticalAlign="bottom"
            height={36}
            formatter={(value) => (
              <span className="text-sm text-gray-600 dark:text-gray-400">{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
