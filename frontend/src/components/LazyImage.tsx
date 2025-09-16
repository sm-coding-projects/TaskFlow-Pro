import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface LazyImageProps {
  src: string;
  alt: string;
  placeholder?: string; // Low-res placeholder image
  blurDataURL?: string; // Base64 blur placeholder
  className?: string;
  width?: number;
  height?: number;
  objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
  onLoad?: () => void;
  onError?: () => void;
  threshold?: number; // Intersection observer threshold
  rootMargin?: string; // Intersection observer root margin
}

export const LazyImage: React.FC<LazyImageProps> = ({
  src,
  alt,
  placeholder,
  blurDataURL,
  className = '',
  width,
  height,
  objectFit = 'cover',
  onLoad,
  onError,
  threshold = 0.1,
  rootMargin = '50px'
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(placeholder || blurDataURL || '');
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Generate blur placeholder if not provided
  const generateBlurPlaceholder = useCallback((originalSrc: string): string => {
    // Create a simple gradient or color based on image URL hash
    const hash = originalSrc.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);

    const hue = Math.abs(hash) % 360;
    return `data:image/svg+xml;base64,${btoa(`
      <svg width="100" height="100" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="blur">
            <feGaussianBlur stdDeviation="8"/>
          </filter>
        </defs>
        <rect width="100%" height="100%" fill="hsl(${hue}, 30%, 80%)"/>
        <rect width="100%" height="100%" fill="hsl(${hue + 60}, 40%, 70%)" opacity="0.3" filter="url(#blur)"/>
      </svg>
    `)}`;
  }, []);

  // Intersection Observer for lazy loading
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !isInView) {
          setIsInView(true);
        }
      },
      {
        threshold,
        rootMargin
      }
    );

    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, [threshold, rootMargin, isInView]);

  // Load image when in view
  useEffect(() => {
    if (isInView && !isLoaded && !hasError) {
      const img = new Image();

      img.onload = () => {
        setCurrentSrc(src);
        setIsLoaded(true);
        onLoad?.();
      };

      img.onerror = () => {
        setHasError(true);
        onError?.();
      };

      img.src = src;
    }
  }, [isInView, src, isLoaded, hasError, onLoad, onError]);

  // Initialize placeholder
  useEffect(() => {
    if (!currentSrc && (placeholder || blurDataURL)) {
      setCurrentSrc(placeholder || blurDataURL || '');
    } else if (!currentSrc) {
      setCurrentSrc(generateBlurPlaceholder(src));
    }
  }, [placeholder, blurDataURL, src, currentSrc, generateBlurPlaceholder]);

  const containerStyle: React.CSSProperties = {
    width: width ? `${width}px` : '100%',
    height: height ? `${height}px` : '100%',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#f3f4f6'
  };

  const imageStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit,
    transition: 'opacity 0.3s ease-in-out'
  };

  return (
    <div ref={containerRef} style={containerStyle} className={className}>
      <AnimatePresence mode="wait">
        {hasError ? (
          <motion.div
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-center w-full h-full bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
          >
            <div className="text-center">
              <svg
                className="w-8 h-8 mx-auto mb-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <p className="text-xs">Failed to load</p>
            </div>
          </motion.div>
        ) : (
          <motion.img
            key={isLoaded ? 'loaded' : 'placeholder'}
            ref={imgRef}
            src={currentSrc}
            alt={alt}
            style={{
              ...imageStyle,
              filter: isLoaded ? 'none' : 'blur(4px)',
              transform: isLoaded ? 'scale(1)' : 'scale(1.05)'
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0"
          />
        )}
      </AnimatePresence>

      {/* Loading indicator */}
      {isInView && !isLoaded && !hasError && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 flex items-center justify-center bg-gray-100/50 dark:bg-gray-800/50"
        >
          <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </motion.div>
      )}

      {/* Progressive enhancement indicator */}
      {!isInView && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-800">
          <div className="w-4 h-4 bg-gray-300 dark:bg-gray-600 rounded animate-pulse" />
        </div>
      )}
    </div>
  );
};

// Hook for preloading images
export const useImagePreloader = () => {
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  const [loadingImages, setLoadingImages] = useState<Set<string>>(new Set());

  const preloadImage = useCallback((src: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (loadedImages.has(src)) {
        resolve();
        return;
      }

      if (loadingImages.has(src)) {
        // Already loading, wait for it
        const checkInterval = setInterval(() => {
          if (loadedImages.has(src)) {
            clearInterval(checkInterval);
            resolve();
          }
        }, 100);
        return;
      }

      setLoadingImages(prev => new Set(prev).add(src));

      const img = new Image();
      img.onload = () => {
        setLoadedImages(prev => new Set(prev).add(src));
        setLoadingImages(prev => {
          const newSet = new Set(prev);
          newSet.delete(src);
          return newSet;
        });
        resolve();
      };

      img.onerror = () => {
        setLoadingImages(prev => {
          const newSet = new Set(prev);
          newSet.delete(src);
          return newSet;
        });
        reject(new Error(`Failed to load image: ${src}`));
      };

      img.src = src;
    });
  }, [loadedImages, loadingImages]);

  const preloadImages = useCallback((sources: string[]): Promise<void[]> => {
    return Promise.allSettled(sources.map(preloadImage)) as Promise<void[]>;
  }, [preloadImage]);

  const isImageLoaded = useCallback((src: string) => {
    return loadedImages.has(src);
  }, [loadedImages]);

  const isImageLoading = useCallback((src: string) => {
    return loadingImages.has(src);
  }, [loadingImages]);

  return {
    preloadImage,
    preloadImages,
    isImageLoaded,
    isImageLoading,
    loadedCount: loadedImages.size,
    loadingCount: loadingImages.size
  };
};

// Component for image galleries with lazy loading
interface LazyImageGalleryProps {
  images: Array<{
    src: string;
    alt: string;
    thumbnail?: string;
  }>;
  columns?: number;
  gap?: number;
  className?: string;
  onImageClick?: (index: number) => void;
}

export const LazyImageGallery: React.FC<LazyImageGalleryProps> = ({
  images,
  columns = 3,
  gap = 8,
  className = '',
  onImageClick
}) => {
  return (
    <div
      className={`grid gap-${gap} ${className}`}
      style={{
        gridTemplateColumns: `repeat(${columns}, 1fr)`
      }}
    >
      {images.map((image, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: index * 0.05 }}
          className="aspect-square cursor-pointer hover:scale-105 transition-transform duration-200"
          onClick={() => onImageClick?.(index)}
        >
          <LazyImage
            src={image.src}
            alt={image.alt}
            placeholder={image.thumbnail}
            className="rounded-lg"
            objectFit="cover"
          />
        </motion.div>
      ))}
    </div>
  );
};

// Avatar component with lazy loading
interface LazyAvatarProps {
  src?: string;
  alt: string;
  fallback?: string; // Initials or fallback text
  size?: number;
  className?: string;
}

export const LazyAvatar: React.FC<LazyAvatarProps> = ({
  src,
  alt,
  fallback,
  size = 40,
  className = ''
}) => {
  const [hasError, setHasError] = useState(false);

  const initials = fallback || alt.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 2);

  const generateAvatarColor = (name: string) => {
    const colors = [
      'bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500',
      'bg-purple-500', 'bg-pink-500', 'bg-indigo-500', 'bg-gray-500'
    ];
    const hash = name.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  if (!src || hasError) {
    return (
      <div
        className={`flex items-center justify-center text-white font-semibold rounded-full ${generateAvatarColor(alt)} ${className}`}
        style={{
          width: size,
          height: size,
          fontSize: Math.max(size * 0.4, 12)
        }}
      >
        {initials}
      </div>
    );
  }

  return (
    <LazyImage
      src={src}
      alt={alt}
      width={size}
      height={size}
      className={`rounded-full ${className}`}
      objectFit="cover"
      onError={() => setHasError(true)}
    />
  );
};