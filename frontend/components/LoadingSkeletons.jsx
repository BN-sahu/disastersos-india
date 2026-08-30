'use client';

/**
 * Animated skeleton loader for list views.
 * Shows shimmer animation matching the dark emergency theme.
 */
export function ListSkeleton({ rows = 5 }) {
  return (
    <div className="bg-[#111d33]/80 border border-[#1a2d45] rounded-xl overflow-hidden backdrop-blur">
      <div className="px-4 py-3 border-b border-[#1a2d45]">
        <div className="h-4 w-32 bg-[#1a2d45] rounded animate-pulse" />
      </div>
      <div className="divide-y divide-[#1a2d45]">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="px-4 py-3.5 flex items-start gap-3">
            <div className="w-3 h-3 rounded-full mt-1 bg-[#1a2d45] animate-pulse flex-shrink-0" style={{ animationDelay: `${i * 100}ms` }} />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-3/4 bg-[#1a2d45] rounded animate-pulse" style={{ animationDelay: `${i * 100 + 50}ms` }} />
              <div className="h-2.5 w-1/2 bg-[#1a2d45]/60 rounded animate-pulse" style={{ animationDelay: `${i * 100 + 100}ms` }} />
              <div className="flex gap-2 mt-1">
                <div className="h-4 w-16 bg-[#1a2d45]/50 rounded animate-pulse" style={{ animationDelay: `${i * 100 + 150}ms` }} />
                <div className="h-4 w-20 bg-[#1a2d45]/50 rounded animate-pulse" style={{ animationDelay: `${i * 100 + 200}ms` }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardGridSkeleton({ cards = 6, cols = 3 }) {
  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-${cols} gap-4`}>
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="bg-[#111d33]/80 border border-[#1a2d45] rounded-xl p-4 backdrop-blur">
          <div className="flex items-start justify-between mb-3">
            <div className="space-y-2 flex-1">
              <div className="h-3.5 w-2/3 bg-[#1a2d45] rounded animate-pulse" style={{ animationDelay: `${i * 80}ms` }} />
              <div className="h-2.5 w-1/2 bg-[#1a2d45]/60 rounded animate-pulse" style={{ animationDelay: `${i * 80 + 50}ms` }} />
            </div>
            <div className="w-14 h-5 bg-[#1a2d45]/50 rounded-full animate-pulse" style={{ animationDelay: `${i * 80 + 100}ms` }} />
          </div>
          <div className="h-2 bg-[#1a2d45] rounded-full animate-pulse mt-3" style={{ animationDelay: `${i * 80 + 150}ms` }} />
          <div className="flex gap-3 mt-3">
            <div className="h-3 w-20 bg-[#1a2d45]/40 rounded animate-pulse" />
            <div className="h-3 w-16 bg-[#1a2d45]/40 rounded animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StatCardsSkeleton({ count = 5 }) {
  return (
    <div className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-${count} gap-3`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-[#111d33]/80 border border-[#1a2d45] rounded-xl p-4 backdrop-blur">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-4 h-4 bg-[#1a2d45] rounded animate-pulse" />
            <div className="h-2.5 w-20 bg-[#1a2d45]/60 rounded animate-pulse" />
          </div>
          <div className="h-7 w-12 bg-[#1a2d45] rounded animate-pulse" style={{ animationDelay: `${i * 100}ms` }} />
          <div className="h-2 w-16 bg-[#1a2d45]/40 rounded animate-pulse mt-2" />
        </div>
      ))}
    </div>
  );
}

export function MapSkeleton() {
  return (
    <div className="bg-[#0a1628] border border-[#1a2d45] rounded-xl overflow-hidden relative" style={{ height: '100%', minHeight: 260 }}>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full mx-auto mb-3" />
          <div className="h-3 w-24 bg-[#1a2d45] rounded animate-pulse mx-auto" />
        </div>
      </div>
      {/* Fake grid lines */}
      <div className="absolute inset-0 opacity-5">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="absolute h-px bg-slate-500" style={{ top: `${(i + 1) * 12.5}%`, left: 0, right: 0 }} />
        ))}
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="absolute w-px bg-slate-500" style={{ left: `${(i + 1) * 12.5}%`, top: 0, bottom: 0 }} />
        ))}
      </div>
    </div>
  );
}
