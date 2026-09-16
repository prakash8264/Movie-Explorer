import { useEffect, useRef } from 'react';

// INFINITE SCROLL: Reusable IntersectionObserver hook for auto-loading next pages.
// WHAT IS DONE: This file is newly added. It observes a sentinel <div> at the
// bottom of the list and calls fetchNextPage() when the sentinel scrolls into
// view (600px before, via rootMargin). It guards with hasNextPage and
// isFetchingNextPage so no duplicate/extra API calls fire. No new dependency —
// uses the native IntersectionObserver API.
export function useInfiniteScroll({ fetchNextPage, hasNextPage, isFetchingNextPage }) {
  const sentinelRef = useRef(null);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    // No more pages -> nothing to observe.
    if (!hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        // Auto-fetch next page when sentinel becomes visible and no fetch is in flight.
        if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: '600px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  return sentinelRef;
}
