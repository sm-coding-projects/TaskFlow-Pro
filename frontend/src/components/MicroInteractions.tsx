import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, useSpring } from 'framer-motion';

// Ripple effect component
interface RippleEffectProps {
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  rippleColor?: string;
}

export const RippleEffect: React.FC<RippleEffectProps> = ({
  children,
  className = '',
  disabled = false,
  rippleColor = 'rgba(255, 255, 255, 0.6)'
}) => {
  const [ripples, setRipples] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const createRipple = (event: React.MouseEvent) => {
    if (disabled || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const newRipple = {
      id: Date.now(),
      x,
      y
    };

    setRipples(prev => [...prev, newRipple]);

    // Remove ripple after animation
    setTimeout(() => {
      setRipples(prev => prev.filter(r => r.id !== newRipple.id));
    }, 600);
  };

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${className}`}
      onMouseDown={createRipple}
    >
      {children}

      <AnimatePresence>
        {ripples.map((ripple) => (
          <motion.div
            key={ripple.id}
            className="absolute pointer-events-none rounded-full"
            style={{
              left: ripple.x,
              top: ripple.y,
              backgroundColor: rippleColor,
              transform: 'translate(-50%, -50%)'
            }}
            initial={{
              width: 0,
              height: 0,
              opacity: 1
            }}
            animate={{
              width: 400,
              height: 400,
              opacity: 0
            }}
            exit={{
              opacity: 0
            }}
            transition={{
              duration: 0.6,
              ease: 'easeOut'
            }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
};

// Magnetic button effect
interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent) => void;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  className = '',
  strength = 0.3,
  disabled = false,
  onClick
}) => {
  const ref = useRef<HTMLButtonElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, { stiffness: 300, damping: 30 });
  const springY = useSpring(y, { stiffness: 300, damping: 30 });

  const handleMouseMove = (e: React.MouseEvent) => {
    if (disabled || !ref.current) return;

    const rect = ref.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const deltaX = (e.clientX - centerX) * strength;
    const deltaY = (e.clientY - centerY) * strength;

    x.set(deltaX);
    y.set(deltaY);
  };

  const handleMouseLeave = () => {
    if (disabled) return;
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      ref={ref}
      className={className}
      style={{
        x: springX,
        y: springY
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      disabled={disabled}
      whileTap={{ scale: 0.95 }}
      whileHover={{ scale: 1.05 }}
    >
      {children}
    </motion.button>
  );
};

// Floating action button with expandable menu
interface FloatingActionButtonProps {
  mainIcon: React.ReactNode;
  actions: Array<{
    icon: React.ReactNode;
    label: string;
    onClick: () => void;
    color?: string;
  }>;
  className?: string;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
}

export const FloatingActionButton: React.FC<FloatingActionButtonProps> = ({
  mainIcon,
  actions,
  className = '',
  position = 'bottom-right'
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const positionClasses = {
    'bottom-right': 'fixed bottom-6 right-6',
    'bottom-left': 'fixed bottom-6 left-6',
    'top-right': 'fixed top-6 right-6',
    'top-left': 'fixed top-6 left-6'
  };

  const menuDirection = position.includes('bottom') ? 'up' : 'down';

  return (
    <div className={`${positionClasses[position]} ${className} z-50`}>
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`flex flex-col gap-3 mb-4 ${menuDirection === 'down' ? 'order-last mt-4 mb-0' : ''}`}
          >
            {actions.map((action, index) => (
              <motion.button
                key={index}
                initial={{
                  opacity: 0,
                  scale: 0,
                  y: menuDirection === 'up' ? 20 : -20
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: 0
                }}
                exit={{
                  opacity: 0,
                  scale: 0,
                  y: menuDirection === 'up' ? 20 : -20
                }}
                transition={{
                  delay: index * 0.05,
                  type: 'spring',
                  stiffness: 400,
                  damping: 25
                }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => {
                  action.onClick();
                  setIsExpanded(false);
                }}
                className={`
                  relative group flex items-center justify-center w-12 h-12 rounded-full shadow-lg
                  ${action.color || 'bg-blue-500 hover:bg-blue-600'} text-white
                  transition-colors duration-200
                `}
                title={action.label}
              >
                {action.icon}

                {/* Tooltip */}
                <div className={`
                  absolute ${position.includes('right') ? 'right-full mr-3' : 'left-full ml-3'}
                  top-1/2 transform -translate-y-1/2
                  bg-gray-900 text-white text-sm px-2 py-1 rounded
                  opacity-0 group-hover:opacity-100 transition-opacity duration-200
                  pointer-events-none whitespace-nowrap
                `}>
                  {action.label}
                </div>
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsExpanded(!isExpanded)}
        className="
          relative w-14 h-14 bg-blue-500 hover:bg-blue-600 text-white rounded-full shadow-lg
          flex items-center justify-center transition-colors duration-200
        "
      >
        <motion.div
          animate={{ rotate: isExpanded ? 45 : 0 }}
          transition={{ duration: 0.2 }}
        >
          {mainIcon}
        </motion.div>
      </motion.button>
    </div>
  );
};

// Pulsing dot indicator
interface PulsingDotProps {
  color?: string;
  size?: number;
  pulseScale?: number;
  className?: string;
}

export const PulsingDot: React.FC<PulsingDotProps> = ({
  color = 'bg-green-500',
  size = 8,
  pulseScale = 2,
  className = ''
}) => {
  return (
    <div className={`relative ${className}`}>
      <motion.div
        className={`absolute rounded-full ${color} opacity-75`}
        style={{
          width: size,
          height: size
        }}
        animate={{
          scale: [1, pulseScale, 1],
          opacity: [0.75, 0.25, 0.75]
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
      />
      <div
        className={`rounded-full ${color}`}
        style={{
          width: size,
          height: size
        }}
      />
    </div>
  );
};

// Loading spinner with custom styles
interface LoadingSpinnerProps {
  size?: number;
  color?: string;
  className?: string;
  variant?: 'spinner' | 'dots' | 'pulse' | 'bars';
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 24,
  color = 'text-blue-500',
  className = '',
  variant = 'spinner'
}) => {
  if (variant === 'dots') {
    return (
      <div className={`flex space-x-1 ${className}`}>
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className={`w-2 h-2 rounded-full ${color.replace('text-', 'bg-')}`}
            animate={{
              scale: [1, 1.5, 1],
              opacity: [0.5, 1, 0.5]
            }}
            transition={{
              duration: 0.6,
              repeat: Infinity,
              delay: i * 0.1
            }}
          />
        ))}
      </div>
    );
  }

  if (variant === 'pulse') {
    return (
      <motion.div
        className={`rounded-full ${color.replace('text-', 'bg-')} ${className}`}
        style={{ width: size, height: size }}
        animate={{
          scale: [1, 1.2, 1],
          opacity: [1, 0.5, 1]
        }}
        transition={{
          duration: 1,
          repeat: Infinity
        }}
      />
    );
  }

  if (variant === 'bars') {
    return (
      <div className={`flex space-x-1 ${className}`}>
        {[0, 1, 2, 3].map((i) => (
          <motion.div
            key={i}
            className={`w-1 ${color.replace('text-', 'bg-')}`}
            style={{ height: size }}
            animate={{
              scaleY: [1, 2, 1]
            }}
            transition={{
              duration: 0.8,
              repeat: Infinity,
              delay: i * 0.1
            }}
          />
        ))}
      </div>
    );
  }

  // Default spinner
  return (
    <motion.div
      className={`border-2 border-current border-t-transparent rounded-full ${color} ${className}`}
      style={{ width: size, height: size }}
      animate={{ rotate: 360 }}
      transition={{
        duration: 1,
        repeat: Infinity,
        ease: 'linear'
      }}
    />
  );
};

// Morphing icon button
interface MorphingIconProps {
  icon1: React.ReactNode;
  icon2: React.ReactNode;
  isToggled: boolean;
  onToggle: () => void;
  className?: string;
  size?: number;
}

export const MorphingIcon: React.FC<MorphingIconProps> = ({
  icon1,
  icon2,
  isToggled,
  onToggle,
  className = '',
  size = 24
}) => {
  return (
    <motion.button
      className={`relative overflow-hidden ${className}`}
      style={{ width: size, height: size }}
      onClick={onToggle}
      whileTap={{ scale: 0.9 }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={isToggled ? 'icon2' : 'icon1'}
          initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
          transition={{ duration: 0.2 }}
          className="absolute inset-0 flex items-center justify-center"
        >
          {isToggled ? icon2 : icon1}
        </motion.div>
      </AnimatePresence>
    </motion.button>
  );
};

// Shake animation for errors
export const useShakeAnimation = () => {
  const [shouldShake, setShouldShake] = useState(false);

  const triggerShake = () => {
    setShouldShake(true);
    setTimeout(() => setShouldShake(false), 500);
  };

  const shakeVariants = {
    shake: {
      x: [0, -10, 10, -10, 10, 0],
      transition: { duration: 0.5 }
    },
    normal: {
      x: 0
    }
  };

  return {
    triggerShake,
    shouldShake,
    shakeVariants,
    animate: shouldShake ? 'shake' : 'normal'
  };
};

// Bounce entrance animation
interface BounceEntranceProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

export const BounceEntrance: React.FC<BounceEntranceProps> = ({
  children,
  delay = 0,
  className = ''
}) => {
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{
        type: 'spring',
        stiffness: 400,
        damping: 10,
        delay
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

// Slide in from direction
interface SlideInProps {
  children: React.ReactNode;
  direction?: 'left' | 'right' | 'up' | 'down';
  delay?: number;
  distance?: number;
  className?: string;
}

export const SlideIn: React.FC<SlideInProps> = ({
  children,
  direction = 'left',
  delay = 0,
  distance = 50,
  className = ''
}) => {
  const getInitialPosition = () => {
    switch (direction) {
      case 'left': return { x: -distance, y: 0 };
      case 'right': return { x: distance, y: 0 };
      case 'up': return { x: 0, y: -distance };
      case 'down': return { x: 0, y: distance };
      default: return { x: -distance, y: 0 };
    }
  };

  return (
    <motion.div
      initial={{ ...getInitialPosition(), opacity: 0 }}
      animate={{ x: 0, y: 0, opacity: 1 }}
      transition={{
        type: 'spring',
        stiffness: 300,
        damping: 30,
        delay
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

// Count up animation for numbers
interface CountUpProps {
  from?: number;
  to: number;
  duration?: number;
  className?: string;
  prefix?: string;
  suffix?: string;
}

export const CountUp: React.FC<CountUpProps> = ({
  from = 0,
  to,
  duration = 1,
  className = '',
  prefix = '',
  suffix = ''
}) => {
  const count = useMotionValue(from);
  const rounded = useTransform(count, Math.round);

  useEffect(() => {
    const animation = count.set(to);
    return () => animation?.stop?.();
  }, [count, to]);

  return (
    <motion.span className={className}>
      {prefix}
      <motion.span>{rounded}</motion.span>
      {suffix}
    </motion.span>
  );
};