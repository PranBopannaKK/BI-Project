"use client";

import { useState } from "react";
import { FiAlertTriangle, FiXCircle, FiCheckCircle, FiChevronDown } from "react-icons/fi";
import { CanonicalField, ColumnMapping } from "@/lib/csv/types";

const CANONICAL_FIELDS: CanonicalField[] = [
  "productName",
  "category",
  "quantity",
  "salesAmount",
  "costPrice",
  "profit",
  "date",
  "region",
  "customerName",
];

const FIELD_LABELS: Record<CanonicalField, string> = {
  productName: "Product Name",
  category: "Category",
  quantity: "Quantity",
  salesAmount: "Sales Amount",
  costPrice: "Cost Price",
  profit: "Profit",
  date: "Date",
  region: "Region",
  customerName: "Customer Name",
};

interface Props {
  /** Auto-detected mappings from the upload step */
  mappings: ColumnMapping[];
  sessionId: string;
  replaceAll: boolean;
  onSuccess: (result: { inserted: number; skipped: number; anomalies: number }) => void;
  onError: (message: string) => void;
}

/**
 * Column Mapping Review table.
 * Lets users override low-confidence or incorrect auto-mappings before import.
 */
export default function ColumnMappingReview({
  mappings,
  sessionId,
  replaceAll,
  onSuccess,
  onError,
}: Props) {
  const [confirmed, setConfirmed] = useState<ColumnMapping[]>(
    mappings.map((m) => ({ ...m }))
  );
  const [loading, setLoading] = useState(false);

  function setMapping(index: number, value: CanonicalField | null) {
    setConfirmed((prev) =>
      prev.map((m, i) =>
        i === index
          ? { ...m, mappedTo: value, needsReview: false }
          : m
      )
    );
  }

  async function handleConfirm() {
    setLoading(true);
    try {
      const res = await fetch("/api/upload/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, confirmedMappings: confirmed, replaceAll }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error ?? "Import failed");
      } else {
        onSuccess({ inserted: data.inserted, skipped: data.skipped, anomalies: data.anomalies });
      }
    } catch {
      onError("Network error — could not reach the server.");
    } finally {
      setLoading(false);
    }
  }

  const highConfidence = confirmed.filter((m) => !m.needsReview && m.mappedTo).length;
  const needsReview = confirmed.filter((m) => m.needsReview && m.mappedTo).length;
  const unmapped = confirmed.filter((m) => !m.mappedTo).length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-card p-4 flex items-center gap-3">
          <FiCheckCircle className="text-emerald-500 w-5 h-5 flex-shrink-0" />
          <div>
            <p className="text-xs text-gray-500">Auto-Mapped</p>
            <p className="font-black text-lg text-emerald-500">{highConfidence}</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3">
          <FiAlertTriangle className="text-amber-500 w-5 h-5 flex-shrink-0" />
          <div>
            <p className="text-xs text-gray-500">Needs Review</p>
            <p className="font-black text-lg text-amber-500">{needsReview}</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3">
          <FiXCircle className="text-rose-500 w-5 h-5 flex-shrink-0" />
          <div>
            <p className="text-xs text-gray-500">Unmapped</p>
            <p className="font-black text-lg text-rose-500">{unmapped}</p>
          </div>
        </div>
      </div>

      {/* Mapping table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 dark:border-dark-border">
                <th className="px-5 py-3 text-left text-xs font-black uppercase tracking-widest text-gray-400">CSV Column</th>
                <th className="px-5 py-3 text-left text-xs font-black uppercase tracking-widest text-gray-400">Maps To</th>
                <th className="px-5 py-3 text-left text-xs font-black uppercase tracking-widest text-gray-400">Confidence</th>
                <th className="px-5 py-3 text-left text-xs font-black uppercase tracking-widest text-gray-400">Override</th>
              </tr>
            </thead>
            <tbody>
              {confirmed.map((m, i) => {
                const isUnmapped = !m.mappedTo;
                const isLow = m.needsReview && m.mappedTo;

                return (
                  <tr
                    key={m.detectedHeader}
                    className={`border-b border-gray-50 dark:border-dark-border/50 transition-colors ${
                      isUnmapped
                        ? "bg-rose-50/50 dark:bg-rose-500/5"
                        : isLow
                        ? "bg-amber-50/50 dark:bg-amber-500/5"
                        : ""
                    }`}
                  >
                    {/* Original header */}
                    <td className="px-5 py-3">
                      <code className="text-xs bg-gray-100 dark:bg-dark-bg px-2 py-1 rounded font-mono">
                        {m.detectedHeader}
                      </code>
                    </td>

                    {/* Current mapping label */}
                    <td className="px-5 py-3 font-semibold text-gray-700 dark:text-gray-300">
                      {m.mappedTo ? FIELD_LABELS[m.mappedTo] : (
                        <span className="text-rose-500 text-xs font-black uppercase">Skipped</span>
                      )}
                    </td>

                    {/* Confidence badge */}
                    <td className="px-5 py-3">
                      {m.mappedTo ? (
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-black ${
                          m.confidence >= 70
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                            : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                        }`}>
                          {m.confidence}%
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded-full text-xs font-black bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400">
                          —
                        </span>
                      )}
                    </td>

                    {/* Override dropdown */}
                    <td className="px-5 py-3">
                      <div className="relative inline-block">
                        <select
                          value={m.mappedTo ?? "__skip__"}
                          onChange={(e) =>
                            setMapping(
                              i,
                              e.target.value === "__skip__"
                                ? null
                                : (e.target.value as CanonicalField)
                            )
                          }
                          className="appearance-none text-xs bg-white dark:bg-dark-bg border border-gray-200 dark:border-dark-border rounded-lg px-3 py-1.5 pr-7 font-semibold text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                        >
                          <option value="__skip__">— Skip column —</option>
                          {CANONICAL_FIELDS.map((f) => (
                            <option key={f} value={f}>
                              {FIELD_LABELS[f]}
                            </option>
                          ))}
                        </select>
                        <FiChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleConfirm}
          disabled={loading}
          className="flex items-center gap-3 px-10 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-xl shadow-brand-500/30 active:scale-95 transition-all disabled:opacity-50"
        >
          {loading ? (
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <FiCheckCircle className="w-4 h-4" />
          )}
          {replaceAll ? "Replace & Import" : "Confirm & Import"}
        </button>
      </div>
    </div>
  );
}
