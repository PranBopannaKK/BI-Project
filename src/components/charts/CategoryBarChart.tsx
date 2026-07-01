"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface DataPoint {
  category: string;
  sales: number;
}

const COLORS = ["#6366f1", "#8b5cf6", "#a855f7", "#ec4899", "#f43f5e", "#f97316", "#eab308", "#10b981"];

export default function CategoryBarChart({ data }: { data: DataPoint[] }) {
  return (
    <div className="chart-container">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
        Sales by Category
      </h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
        Revenue distribution across categories
      </p>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f020" />
          <XAxis
            dataKey="category"
            stroke="#94a3b8"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#94a3b8"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "rgba(15, 15, 26, 0.9)",
              border: "1px solid rgba(99, 102, 241, 0.3)",
              borderRadius: "12px",
              color: "#fff",
            }}
            formatter={(value: number) => [`$${value.toLocaleString()}`, "Sales"]}
          />
          <Bar dataKey="sales" radius={[8, 8, 0, 0]} barSize={40}>
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
