import { useCallback, useRef } from 'react';
import { useSwipeable } from 'react-swipeable';

interface MobileGesturesOptions {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  onPullToRefresh?: () => void;
  onTouchStart?: (e: TouchEvent) => void;
  onTouchMove?: (e: TouchEvent) => void;
  onTouchEnd?: (e: TouchEvent) => void;
  swipeThreshold?: number;
  pullThreshold?: number;
  preventDefaultTouchmoveEvent?: boolean;
}

export const useMobileGestures = (options: MobileGesturesOptions = {}) => {
  const {
    onSwipeLeft,
    onSwipeRight,
    onSwipeUp,
    onSwipeDown,
    onPullToRefresh,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    swipeThreshold = 50,
    pullThreshold = 100,
    preventDefaultTouchmoveEvent = true,
  } = options;

  const startY = useRef(0);
  const isDragging = useRef(false);
  const isScrolledToTop = useRef(false);

  // Check if element is scrolled to top
  const checkScrollTop = useCallback(() => {
    isScrolledToTop.current = window.scrollY === 0;
  }, []);

  const handleTouchStart = useCallback((e: TouchEvent) => {
    startY.current = e.touches[0].clientY;
    isDragging.current = false;
    checkScrollTop();
    onTouchStart?.(e);
  }, [onTouchStart, checkScrollTop]);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!e.touches[0]) return;

    const currentY = e.touches[0].clientY;
    const deltaY = currentY - startY.current;

    // Pull to refresh logic
    if (isScrolledToTop.current && deltaY > 0 && deltaY > pullThreshold) {
      if (!isDragging.current) {
        isDragging.current = true;
        onPullToRefresh?.();
      }
    }

    onTouchMove?.(e);
  }, [onTouchMove, onPullToRefresh, pullThreshold]);

  const handleTouchEnd = useCallback((e: TouchEvent) => {
    isDragging.current = false;
    onTouchEnd?.(e);
  }, [onTouchEnd]);

  const swipeHandlers = useSwipeable({
    onSwipedLeft: onSwipeLeft,
    onSwipedRight: onSwipeRight,
    onSwipedUp: onSwipeUp,
    onSwipedDown: onSwipeDown,
    preventDefaultTouchmoveEvent,
    trackMouse: false, // Only track touch events
    delta: swipeThreshold,
  });

  return {
    ...swipeHandlers,
    onTouchStart: handleTouchStart,
    onTouchMove: handleTouchMove,
    onTouchEnd: handleTouchEnd,
  };
};

// Hook for long press detection
export const useLongPress = (
  onLongPress: () => void,
  delay: number = 500
) => {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const start = useCallback(() => {
    timeoutRef.current = setTimeout(onLongPress, delay);
  }, [onLongPress, delay]);

  const clear = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  return {
    onTouchStart: start,
    onTouchEnd: clear,
    onTouchMove: clear,
    onMouseDown: start,
    onMouseUp: clear,
    onMouseLeave: clear,
  };
};

// Hook for detecting mobile device
export const useIsMobile = () => {
  const isMobile = () => {
    return window.innerWidth <= 768 ||
           'ontouchstart' in window ||
           navigator.maxTouchPoints > 0;
  };

  return isMobile();
};