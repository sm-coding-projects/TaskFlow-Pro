import { motion } from 'framer-motion';

export function CardSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700 mb-3"
    >
      <div className="animate-pulse">
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-3"></div>
        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-5/6 mb-4"></div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
            <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
          </div>
          <div className="w-6 h-6 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
        </div>
      </div>
    </motion.div>
  );
}

export function ColumnSkeleton() {
  return (
    <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 min-h-[calc(100vh-16rem)] w-80">
      <div className="animate-pulse">
        <div className="flex items-center justify-between mb-4">
          <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full w-8"></div>
        </div>

        {[1, 2, 3].map(i => (
          <CardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

export function BoardSkeleton() {
  return (
    <div className="flex gap-6 overflow-x-auto p-6">
      {[1, 2, 3, 4].map(i => (
        <ColumnSkeleton key={i} />
      ))}
    </div>
  );
}