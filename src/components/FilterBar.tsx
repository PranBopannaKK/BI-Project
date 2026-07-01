"use client";

import { useState } from "react";
import { FiFilter, FiX } from "react-icons/fi";

interface FilterBarProps {
  categories: string[];
  regions: string[];
  onFilter: (filters: {
    startDate: string;
    endDate: string;
    category: string;
    region: string;
  }) => void;
}

export default function FilterBar({ categories, regions, onFilter }: FilterBarProps) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [category, setCategory] = useState("");
  const [region, setRegion] = useState("");
  const [open, setOpen] = useState(false);

  const handleApply = () => {
    onFilter({ startDate, endDate, category, region });
  };

  const handleClear = () => {
    setStartDate("");
    setEndDate("");
    setCategory("");
    setRegion("");
    onFilter({ startDate: "", endDate: "", category: "", region: "" });
  };

  const hasFilters = startDate || endDate || category || region;

  return (
    <div className="glass-card p-4 mb-6">
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
        >
          <FiFilter className="w-4 h-4" />
          Filters
          {hasFilters && (
            <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
          )}
        </button>
        {hasFilters && (
          <button
            onClick={handleClear}
            className="flex items-center gap-1 text-xs text-red-500 hover:text-red-600 transition-colors"
          >
            <FiX className="w-3 h-3" />
            Clear all
          </button>
        )}
      </div>

      {open && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 animate-fade-in">
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-field text-sm py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input-field text-sm py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input-field text-sm py-2"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
              Region
            </label>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="input-field text-sm py-2"
            >
              <option value="">All Regions</option>
              {regions.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button onClick={handleApply} className="btn-primary w-full py-2 text-sm text-center">
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
