// File: src/components/SkeletonCard.tsx
import React from 'react';

export default function SkeletonCard() {
  return (
    <div className="bg-white dark:bg-dark-card p-6 rounded-2xl border border-gray-100 dark:border-dark-border shadow-soft animate-pulse">
      <div className="flex justify-between items-start mb-4">
        <div className="w-10 h-10 bg-gray-200 dark:bg-dark-bg rounded-xl" />
        <div className="w-16 h-4 bg-gray-100 dark:bg-dark-bg rounded-full" />
      </div>
      <div className="w-24 h-8 bg-gray-200 dark:bg-dark-bg rounded-lg mb-2" />
      <div className="w-full h-2 bg-gray-100 dark:bg-dark-bg rounded-full" />
    </div>
  );
}
