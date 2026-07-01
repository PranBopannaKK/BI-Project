"use client";

import { FiCheckCircle, FiAlertTriangle, FiXCircle, FiCalendar, FiRepeat, FiTrendingUp } from "react-icons/fi";
import { IngestionSummary } from "@/lib/csv/types";

interface ImportResult {
  inserted: number;
  skipped: number;
  anomalies: number;
}

interface Props {
  summary: IngestionSummary;
  importResult: ImportResult;
  onReset: () => void;
}

/**
 * Post-import summary card showing data quality stats and import results.
 * Includes a "New Upload" button to reset the page for the next file.
 */
export default function IngestionSummaryCard({ summary, importResult, onReset }: Props) {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Import result hero */}
      <div className="glass-card p-8 bg-gradient-to-br from-emerald-500/10 to-brand-600/10 border-emerald-500/20 text-center">
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
            <FiCheckCircle className="w-8 h-8 text-white" />
          </div>
        </div>
        <h2 className="text-2xl font-black text-gray-900 dark:text-white mb-1">
          Import Complete
        </h2>
        <p className="text-gray-500 text-sm mb-6">
          {importResult.inserted} records inserted · {importResult.skipped} skipped · {importResult.anomalies} anomalies
        </p>
        <button
          onClick={onReset}
          className="inline-flex items-center gap-2 px-8 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-xl shadow-brand-500/30 active:scale-95 transition-all"
        >
          <FiRepeat className="w-4 h-4" />
          New Upload
        </button>
      </div>

      {/* Data quality grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatTile
          icon={<FiCheckCircle className="text-emerald-500 w-5 h-5" />}
          label="Clean Rows"
          value={summary.cleanRows}
          of={summary.totalRows}
          color="emerald"
        />
        <StatTile
          icon={<FiAlertTriangle className="text-amber-500 w-5 h-5" />}
          label="Anomalies"
          value={summary.anomalyRows}
          of={summary.totalRows}
          color="amber"
        />
        <StatTile
          icon={<FiRepeat className="text-purple-500 w-5 h-5" />}
          label="Duplicates"
          value={summary.duplicateSuspected}
          of={summary.totalRows}
          color="purple"
        />
        <StatTile
          icon={<FiCalendar className="text-rose-500 w-5 h-5" />}
          label="Invalid Dates"
          value={summary.dateInvalidRows}
          of={summary.totalRows}
          color="rose"
        />
      </div>

      {/* Profit auto-calculated notice */}
      {summary.profitAutoCalculated && (
        <div className="glass-card p-4 flex items-center gap-3 border-brand-500/20 bg-brand-500/5">
          <FiTrendingUp className="text-brand-500 flex-shrink-0" />
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <span className="font-bold text-brand-500">Profit auto-calculated</span> — the uploaded
            file had no profit column, so <code className="text-xs bg-gray-100 dark:bg-dark-bg px-1 rounded">profit = salesAmount − costPrice</code> was applied.
          </p>
        </div>
      )}

      {/* Column mapping report */}
      {summary.unmappedColumns.length > 0 && (
        <div className="glass-card p-5">
          <h3 className="text-sm font-black uppercase tracking-widest text-gray-400 mb-3 flex items-center gap-2">
            <FiXCircle className="text-rose-500" /> Skipped Columns
          </h3>
          <div className="flex flex-wrap gap-2">
            {summary.unmappedColumns.map((col) => (
              <span
                key={col}
                className="text-xs px-3 py-1 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400 font-mono font-semibold"
              >
                {col}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Category / region remaps */}
      {(summary.categoryRemapped.length > 0 || summary.regionRemapped.length > 0) && (
        <div className="glass-card p-5 space-y-4">
          <h3 className="text-sm font-black uppercase tracking-widest text-gray-400 mb-1">
            Fuzzy Remapping Applied
          </h3>
          {summary.categoryRemapped.length > 0 && (
            <RemapList label="Category" items={summary.categoryRemapped} />
          )}
          {summary.regionRemapped.length > 0 && (
            <RemapList label="Region" items={summary.regionRemapped} />
          )}
        </div>
      )}
    </div>
  );
}

function StatTile({
  icon, label, value, of: total, color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  of: number;
  color: 'emerald' | 'amber' | 'purple' | 'rose';
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="glass-card p-4">
      <div className="flex items-center gap-2 mb-2">{icon}<span className="text-xs text-gray-500">{label}</span></div>
      <p className="text-2xl font-black text-gray-900 dark:text-white">{value}</p>
      <p className="text-xs text-gray-400">{pct}% of {total} rows</p>
    </div>
  );
}

function RemapList({
  label, items,
}: {
  label: string;
  items: { original: string; mapped: string }[];
}) {
  return (
    <div>
      <p className="text-xs font-bold text-gray-500 mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {items.map((r, i) => (
          <span key={i} className="text-xs px-3 py-1 rounded-full bg-brand-100 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400 font-semibold">
            → {r.mapped}
          </span>
        ))}
      </div>
    </div>
  );
}
