export default function Loading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="h-10 w-64 bg-gray-200 dark:bg-dark-border rounded-lg" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-32 bg-gray-200 dark:bg-dark-border rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="h-72 bg-gray-200 dark:bg-dark-border rounded-2xl" />
        <div className="h-72 bg-gray-200 dark:bg-dark-border rounded-2xl" />
      </div>
      <div className="h-64 bg-gray-200 dark:bg-dark-border rounded-2xl" />
    </div>
  );
}
