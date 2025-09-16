import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';

interface VirtualScrollListProps<T> {
  items: T[];
  itemHeight: number;
  containerHeight: number;
  renderItem: (item: T, index: number) => React.ReactNode;
  overscan?: number; // Number of items to render outside visible area
  className?: string;
  onScroll?: (scrollTop: number) => void;
}

export function VirtualScrollList<T>({
  items,
  itemHeight,
  containerHeight,
  renderItem,
  overscan = 5,
  className = '',
  onScroll
}: VirtualScrollListProps<T>) {
  const [scrollTop, setScrollTop] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const visibleRange = useMemo(() => {
    const visibleCount = Math.ceil(containerHeight / itemHeight);
    const startIndex = Math.floor(scrollTop / itemHeight);
    const endIndex = Math.min(
      startIndex + visibleCount + overscan,
      items.length
    );

    return {
      start: Math.max(0, startIndex - overscan),
      end: endIndex,
      total: items.length
    };
  }, [scrollTop, containerHeight, itemHeight, items.length, overscan]);

  const visibleItems = useMemo(() => {
    return items.slice(visibleRange.start, visibleRange.end).map((item, index) => ({
      item,
      index: visibleRange.start + index,
      top: (visibleRange.start + index) * itemHeight
    }));
  }, [items, visibleRange, itemHeight]);

  const totalHeight = items.length * itemHeight;
  const offsetY = visibleRange.start * itemHeight;

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const newScrollTop = e.currentTarget.scrollTop;
    setScrollTop(newScrollTop);
    onScroll?.(newScrollTop);
  }, [onScroll]);

  // Smooth scroll to item
  const scrollToItem = useCallback((index: number, behavior: ScrollBehavior = 'smooth') => {
    if (containerRef.current) {
      const targetScrollTop = Math.max(0, index * itemHeight - containerHeight / 2);
      containerRef.current.scrollTo({
        top: targetScrollTop,
        behavior
      });
    }
  }, [itemHeight, containerHeight]);

  // Scroll to top
  const scrollToTop = useCallback((behavior: ScrollBehavior = 'smooth') => {
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: 0, behavior });
    }
  }, []);

  // Scroll to bottom
  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: totalHeight, behavior });
    }
  }, [totalHeight]);

  return (
    <div
      ref={containerRef}
      className={`overflow-auto ${className}`}
      style={{ height: containerHeight }}
      onScroll={handleScroll}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div
          style={{
            transform: `translateY(${offsetY}px)`,
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0
          }}
        >
          {visibleItems.map(({ item, index }) => (
            <div
              key={index}
              style={{
                height: itemHeight,
                overflow: 'hidden'
              }}
            >
              {renderItem(item, index)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Hook for virtual scrolling with dynamic item heights
export function useVirtualScroll<T>({
  items,
  estimateItemHeight,
  containerHeight,
  overscan = 5
}: {
  items: T[];
  estimateItemHeight: (index: number) => number;
  containerHeight: number;
  overscan?: number;
}) {
  const [scrollTop, setScrollTop] = useState(0);
  const [itemHeights, setItemHeights] = useState<number[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<number, HTMLElement>>(new Map());

  // Calculate cumulative heights for positioning
  const cumulativeHeights = useMemo(() => {
    const heights = [0];
    for (let i = 0; i < items.length; i++) {
      const height = itemHeights[i] ?? estimateItemHeight(i);
      heights.push(heights[heights.length - 1] + height);
    }
    return heights;
  }, [items.length, itemHeights, estimateItemHeight]);

  // Find visible range based on actual heights
  const visibleRange = useMemo(() => {
    let startIndex = 0;
    let endIndex = items.length;

    // Binary search for start index
    let left = 0, right = items.length - 1;
    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      if (cumulativeHeights[mid] <= scrollTop) {
        startIndex = mid;
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }

    // Find end index
    const visibleBottom = scrollTop + containerHeight;
    for (let i = startIndex; i < items.length; i++) {
      if (cumulativeHeights[i] >= visibleBottom) {
        endIndex = i;
        break;
      }
    }

    return {
      start: Math.max(0, startIndex - overscan),
      end: Math.min(endIndex + overscan, items.length)
    };
  }, [scrollTop, containerHeight, cumulativeHeights, items.length, overscan]);

  // Measure item height when it renders
  const measureItem = useCallback((index: number, element: HTMLElement | null) => {
    if (element && itemRefs.current.get(index) !== element) {
      itemRefs.current.set(index, element);

      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) {
          setItemHeights(prev => {
            const newHeights = [...prev];
            newHeights[index] = entry.contentRect.height;
            return newHeights;
          });
        }
      });

      observer.observe(element);

      return () => {
        observer.disconnect();
        itemRefs.current.delete(index);
      };
    }
  }, []);

  const totalHeight = cumulativeHeights[cumulativeHeights.length - 1];

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const scrollToItem = useCallback((index: number, behavior: ScrollBehavior = 'smooth') => {
    if (containerRef.current && index >= 0 && index < items.length) {
      const targetScrollTop = cumulativeHeights[index];
      containerRef.current.scrollTo({
        top: targetScrollTop,
        behavior
      });
    }
  }, [cumulativeHeights, items.length]);

  return {
    containerRef,
    visibleRange,
    totalHeight,
    handleScroll,
    measureItem,
    scrollToItem,
    getItemOffset: (index: number) => cumulativeHeights[index]
  };
}

// Virtualized card list component specifically for TaskFlow
interface VirtualCardListProps {
  cards: any[];
  renderCard: (card: any, index: number, measureRef: (el: HTMLElement | null) => void) => React.ReactNode;
  containerHeight: number;
  estimateCardHeight?: number;
  className?: string;
  onScroll?: (scrollTop: number) => void;
}

export const VirtualCardList: React.FC<VirtualCardListProps> = ({
  cards,
  renderCard,
  containerHeight,
  estimateCardHeight = 120,
  className = '',
  onScroll
}) => {
  const {
    containerRef,
    visibleRange,
    totalHeight,
    handleScroll,
    measureItem,
    scrollToItem
  } = useVirtualScroll({
    items: cards,
    estimateItemHeight: () => estimateCardHeight,
    containerHeight,
    overscan: 3
  });

  const handleScrollWithCallback = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    handleScroll(e);
    onScroll?.(e.currentTarget.scrollTop);
  }, [handleScroll, onScroll]);

  const visibleCards = useMemo(() => {
    return cards.slice(visibleRange.start, visibleRange.end).map((card, i) => ({
      card,
      index: visibleRange.start + i
    }));
  }, [cards, visibleRange]);

  return (
    <div className="relative">
      <div
        ref={containerRef}
        className={`overflow-auto ${className}`}
        style={{ height: containerHeight }}
        onScroll={handleScrollWithCallback}
      >
        <div style={{ height: totalHeight, position: 'relative' }}>
          {visibleCards.map(({ card, index }) => {
            const measureRef = (el: HTMLElement | null) => measureItem(index, el);

            return (
              <motion.div
                key={card.id || index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: index * 0.02 }}
                ref={measureRef}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  transform: `translateY(${visibleRange.start * estimateCardHeight}px)`
                }}
              >
                {renderCard(card, index, measureRef)}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Scroll indicators */}
      {cards.length > 10 && (
        <div className="absolute top-2 right-2 text-xs text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-800 px-2 py-1 rounded-md shadow-sm">
          {visibleRange.start + 1}-{Math.min(visibleRange.end, cards.length)} of {cards.length}
        </div>
      )}

      {/* Quick scroll buttons */}
      {cards.length > 20 && (
        <div className="absolute bottom-4 right-4 flex flex-col gap-2">
          <button
            onClick={() => scrollToItem(0)}
            className="p-2 bg-blue-500 hover:bg-blue-600 text-white rounded-full shadow-lg transition-colors"
            title="Scroll to top"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
          </button>
          <button
            onClick={() => scrollToItem(cards.length - 1)}
            className="p-2 bg-blue-500 hover:bg-blue-600 text-white rounded-full shadow-lg transition-colors"
            title="Scroll to bottom"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
};