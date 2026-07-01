"use client";

import { useState, useRef } from "react";
import toast from "react-hot-toast";
import {
  FiUploadCloud, FiAlertCircle, FiCpu, FiRefreshCcw, FiFileText, FiChevronRight,
} from "react-icons/fi";
import ColumnMappingReview from "@/components/csv/ColumnMappingReview";
import IngestionSummaryCard from "@/components/csv/IngestionSummaryCard";
import { ColumnMapping, IngestionSummary } from "@/lib/csv/types";

type Step = "idle" | "uploading" | "review" | "complete";

interface UploadResult {
  sessionId: string;
  summary: IngestionSummary;
  mappings: ColumnMapping[];
}

interface ImportResult {
  inserted: number;
  skipped: number;
  anomalies: number;
}

export default function BulkUpload() {
  const [step, setStep] = useState<Step>("idle");
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [replaceAll, setReplaceAll] = useState(false);
  const [fileName, setFileName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // ── Step 1: Upload CSV → /api/upload ────────────────────────────────────
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setStep("uploading");

    const form = new FormData();
    form.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error ?? "Upload failed");
        setStep("idle");
        return;
      }

      setUploadResult({
        sessionId: data.sessionId,
        summary: data.summary,
        mappings: data.summary.columnMappingReport,
      });
      setStep("review");
      toast.success(`${data.summary.totalRows} rows detected — review column mapping below`);
    } catch {
      toast.error("Network error during upload");
      setStep("idle");
    }
  }

  // ── Step 2: Confirm mapping → /api/upload/confirm ───────────────────────
  function handleImportSuccess(result: ImportResult) {
    setImportResult(result);
    setStep("complete");
    toast.success(`${result.inserted} records imported successfully!`);
  }

  function handleImportError(message: string) {
    toast.error(message);
  }

  // ── Refresh: reset all state for a new upload ────────────────────────────
  function handleReset() {
    setStep("idle");
    setUploadResult(null);
    setImportResult(null);
    setReplaceAll(false);
    setFileName("");
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="max-w-5xl mx-auto space-y-10 animate-fade-in pb-10">

      {/* ── Header ── */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10px] font-black text-brand-500 uppercase tracking-[0.3em] mb-2">
            Data Ingestion Portal
          </p>
          <h1 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white">
            Adaptive CSV <span className="text-brand-500">Import</span>
          </h1>
          <p className="text-gray-500 text-sm mt-2 max-w-lg">
            Upload any CSV structure — fuzzy column matching normalises headers automatically.
          </p>
        </div>
        {step !== "idle" && (
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 dark:border-dark-border text-sm font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-dark-card transition-colors"
          >
            <FiRefreshCcw className="w-4 h-4" />
            New Upload
          </button>
        )}
      </div>

      {/* ── Step indicator ── */}
      <StepIndicator current={step} />

      {/* ════════════════════════════════════════════════════════════════════
          STEP 1 — File upload dropzone
      ═══════════════════════════════════════════════════════════════════════ */}
      {(step === "idle" || step === "uploading") && (
        <div className="bg-white dark:bg-dark-card p-12 rounded-3xl border-2 border-dashed border-gray-200 dark:border-dark-border shadow-sm flex flex-col items-center gap-8">
          <div className="w-20 h-20 rounded-2xl bg-brand-50 dark:bg-brand-500/10 text-brand-600 flex items-center justify-center">
            {step === "uploading" ? (
              <span className="w-8 h-8 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
            ) : (
              <FiUploadCloud className="w-10 h-10" />
            )}
          </div>

          <div className="text-center">
            <p className="font-black text-gray-900 dark:text-white mb-1">
              {step === "uploading" ? `Processing ${fileName}…` : "Drop your CSV file here"}
            </p>
            <p className="text-sm text-gray-400">Max 10 MB · Any column naming convention accepted</p>
          </div>

          {step === "idle" && (
            <>
              <label className="cursor-pointer">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="sr-only"
                />
                <span className="inline-flex items-center gap-2 px-8 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-lg shadow-brand-500/30 active:scale-95 transition-all">
                  <FiFileText /> Choose CSV File
                </span>
              </label>

              {/* Replace-all toggle */}
              <label className={`flex items-center gap-3 px-5 py-3 rounded-2xl border cursor-pointer transition-all ${
                replaceAll
                  ? "bg-rose-50 dark:bg-rose-500/10 border-rose-300 dark:border-rose-500/40"
                  : "bg-gray-50 dark:bg-dark-bg border-gray-200 dark:border-dark-border"
              }`}>
                <input
                  type="checkbox"
                  checked={replaceAll}
                  onChange={(e) => setReplaceAll(e.target.checked)}
                  className="w-4 h-4 accent-rose-600"
                />
                <span className={`text-xs font-black uppercase tracking-widest ${replaceAll ? "text-rose-600" : "text-gray-500"}`}>
                  Replace all existing data
                </span>
              </label>
              {replaceAll && (
                <p className="text-xs text-rose-500 font-bold text-center max-w-sm -mt-4">
                  All current sales records will be permanently deleted before import.
                </p>
              )}

              {/* Feature callouts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl">
                <InfoTile icon={<FiCpu className="text-brand-600" />} title="Fuzzy Mapping" body="Recognises any header variant — product, sku, item_name, etc." />
                <InfoTile icon={<FiAlertCircle className="text-amber-500" />} title="Data Cleaning" body="Strips currency symbols, normalises dates, auto-calculates profit." />
              </div>
            </>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          STEP 2 — Column mapping review
      ═══════════════════════════════════════════════════════════════════════ */}
      {step === "review" && uploadResult && (
        <>
          <div className="glass-card p-5 flex items-center justify-between">
            <div>
              <p className="font-bold text-gray-900 dark:text-white">{fileName}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {uploadResult.summary.totalRows} rows detected ·{" "}
                {uploadResult.summary.unmappedColumns.length} columns skipped
              </p>
            </div>
            <span className="text-xs font-black text-brand-500 uppercase tracking-widest">
              Review Mapping
            </span>
          </div>

          <ColumnMappingReview
            mappings={uploadResult.mappings}
            sessionId={uploadResult.sessionId}
            replaceAll={replaceAll}
            onSuccess={handleImportSuccess}
            onError={handleImportError}
          />
        </>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          STEP 3 — Import complete
      ═══════════════════════════════════════════════════════════════════════ */}
      {step === "complete" && uploadResult && importResult && (
        <IngestionSummaryCard
          summary={uploadResult.summary}
          importResult={importResult}
          onReset={handleReset}
        />
      )}
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────────────────────

function StepIndicator({ current }: { current: Step }) {
  const steps: { key: Step | "uploading"; label: string }[] = [
    { key: "idle", label: "Upload File" },
    { key: "review", label: "Review Mapping" },
    { key: "complete", label: "Import Done" },
  ];

  const activeIndex =
    current === "idle" || current === "uploading" ? 0 : current === "review" ? 1 : 2;

  return (
    <div className="flex items-center gap-2">
      {steps.map((s, i) => (
        <div key={s.key} className="flex items-center gap-2">
          <div className={`flex items-center gap-2 text-xs font-black uppercase tracking-wider ${
            i <= activeIndex ? "text-brand-500" : "text-gray-300 dark:text-gray-600"
          }`}>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black ${
              i < activeIndex
                ? "bg-brand-500 text-white"
                : i === activeIndex
                ? "bg-brand-100 dark:bg-brand-500/20 text-brand-600"
                : "bg-gray-100 dark:bg-dark-border text-gray-400"
            }`}>
              {i + 1}
            </span>
            {s.label}
          </div>
          {i < steps.length - 1 && (
            <FiChevronRight className={`w-4 h-4 ${i < activeIndex ? "text-brand-400" : "text-gray-200 dark:text-gray-700"}`} />
          )}
        </div>
      ))}
    </div>
  );
}

function InfoTile({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-dark-bg rounded-2xl border border-gray-100 dark:border-dark-border">
      <span className="mt-0.5 flex-shrink-0">{icon}</span>
      <div>
        <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-1">{title}</p>
        <p className="text-xs font-semibold text-gray-700 dark:text-white leading-tight">{body}</p>
      </div>
    </div>
  );
}
