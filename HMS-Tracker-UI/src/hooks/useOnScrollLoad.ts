import React, { useState, useEffect, useRef, useCallback } from 'react';

export interface UseOnScrollLoadOptions {
  initialLimit?: number;
  batchSize?: number;
  thresholdPx?: number; // Distance in pixels from bottom before triggering load
  resetDeps?: any[];     // Dependencies that reset the limit back to initialLimit
}

export function useOnScrollLoad<T>(items: T[], options: UseOnScrollLoadOptions = {}) {
  const {
    initialLimit = 40,
    batchSize = 30,
    thresholdPx = 300,
    resetDeps = []
  } = options;

  const [limit, setLimit] = useState(initialLimit);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLTableRowElement | HTMLDivElement | null>(null);

  // Reset limit whenever items array length changes or reset dependencies change
  useEffect(() => {
    setLimit(initialLimit);
  }, [items.length, ...resetDeps]);

  const loadMore = useCallback(() => {
    setLimit((prev) => {
      if (prev >= items.length) return prev;
      return Math.min(prev + batchSize, items.length);
    });
  }, [items.length, batchSize]);

  // 1. IntersectionObserver on bottom sentinel element
  useEffect(() => {
    const sentinel = sentinelRef.current;
    const container = containerRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0] && entries[0].isIntersecting) {
          loadMore();
        }
      },
      {
        root: container || null,
        rootMargin: `${thresholdPx}px`,
        threshold: 0
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore, thresholdPx, limit]);

  // 2. Direct onScroll handler with rAF throttling for instantaneous 60/120fps responsiveness without layout thrashing
  const rafIdRef = useRef<number | null>(null);

  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLElement>) => {
      if (rafIdRef.current !== null) return;
      const target = e.currentTarget;
      rafIdRef.current = requestAnimationFrame(() => {
        rafIdRef.current = null;
        const distanceFromBottom = target.scrollHeight - target.scrollTop - target.clientHeight;
        if (distanceFromBottom <= thresholdPx) {
          loadMore();
        }
      });
    },
    [loadMore, thresholdPx]
  );

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  const visibleItems = items.slice(0, limit);
  const hasMore = limit < items.length;

  return {
    visibleItems,
    hasMore,
    loadedCount: visibleItems.length,
    totalCount: items.length,
    containerRef,
    sentinelRef,
    handleScroll,
    loadMore,
    setLimit
  };
}
