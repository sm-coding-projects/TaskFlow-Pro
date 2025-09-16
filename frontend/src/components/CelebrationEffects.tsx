import React, { useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';

interface CelebrationEffectsProps {
  trigger?: 'card-complete' | 'milestone' | 'streak' | 'achievement';
  intensity?: 'low' | 'medium' | 'high';
  colors?: string[];
  onComplete?: () => void;
}

export const CelebrationEffects: React.FC<CelebrationEffectsProps> = ({
  trigger = 'card-complete',
  intensity = 'medium',
  colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'],
  onComplete
}) => {
  const triggerConfetti = useCallback(() => {
    const configs = {
      'low': {
        particleCount: 50,
        spread: 60,
        origin: { y: 0.8 }
      },
      'medium': {
        particleCount: 100,
        spread: 70,
        origin: { y: 0.7 }
      },
      'high': {
        particleCount: 200,
        spread: 90,
        origin: { y: 0.6 }
      }
    };

    const config = configs[intensity];

    confetti({
      ...config,
      colors,
      ticks: 300,
      gravity: 0.8,
      decay: 0.9,
      startVelocity: 30,
      scalar: 1.2
    });

    // Add some delayed bursts for high intensity
    if (intensity === 'high') {
      setTimeout(() => {
        confetti({
          ...config,
          particleCount: config.particleCount / 2,
          origin: { x: 0.2, y: 0.8 }
        });
      }, 250);

      setTimeout(() => {
        confetti({
          ...config,
          particleCount: config.particleCount / 2,
          origin: { x: 0.8, y: 0.8 }
        });
      }, 500);
    }

    setTimeout(() => {
      onComplete?.();
    }, 1000);
  }, [intensity, colors, onComplete]);

  const triggerFireworks = useCallback(() => {
    const duration = 3000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    function randomInRange(min: number, max: number) {
      return Math.random() * (max - min) + min;
    }

    const interval = setInterval(() => {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        clearInterval(interval);
        onComplete?.();
        return;
      }

      const particleCount = 50 * (timeLeft / duration);

      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
        colors
      });

      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
        colors
      });
    }, 250);
  }, [colors, onComplete]);

  const triggerStars = useCallback(() => {
    const defaults = {
      spread: 360,
      ticks: 50,
      gravity: 0,
      decay: 0.94,
      startVelocity: 30,
      shapes: ['star'] as confetti.Shape[],
      colors
    };

    function shoot() {
      confetti({
        ...defaults,
        particleCount: 40,
        scalar: 1.2,
        shapes: ['star']
      });

      confetti({
        ...defaults,
        particleCount: 10,
        scalar: 0.75,
        shapes: ['circle']
      });
    }

    setTimeout(shoot, 0);
    setTimeout(shoot, 100);
    setTimeout(shoot, 200);
    setTimeout(() => onComplete?.(), 500);
  }, [colors, onComplete]);

  const triggerEffect = useCallback(() => {
    switch (trigger) {
      case 'card-complete':
        triggerConfetti();
        break;
      case 'milestone':
        triggerFireworks();
        break;
      case 'streak':
        triggerStars();
        break;
      case 'achievement':
        triggerFireworks();
        break;
      default:
        triggerConfetti();
    }
  }, [trigger, triggerConfetti, triggerFireworks, triggerStars]);

  useEffect(() => {
    triggerEffect();
  }, [triggerEffect]);

  return null;
};

// Success animation component
export const SuccessAnimation: React.FC<{
  isVisible: boolean;
  message: string;
  onComplete?: () => void;
}> = ({ isVisible, message, onComplete }) => {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.5 }}
          transition={{ duration: 0.5, ease: 'backOut' }}
          onAnimationComplete={() => {
            setTimeout(onComplete, 1500);
          }}
          className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none"
        >
          <motion.div
            initial={{ y: 50 }}
            animate={{ y: 0 }}
            transition={{ delay: 0.2, duration: 0.5, ease: 'backOut' }}
            className="bg-green-500 text-white px-8 py-4 rounded-2xl shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, duration: 0.3, ease: 'backOut' }}
                className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={3}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </motion.div>
              <motion.span
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4, duration: 0.4 }}
                className="text-lg font-semibold"
              >
                {message}
              </motion.span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Achievement unlock animation
export const AchievementUnlock: React.FC<{
  isVisible: boolean;
  title: string;
  description: string;
  icon?: React.ReactNode;
  onComplete?: () => void;
}> = ({ isVisible, title, description, icon, onComplete }) => {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 flex items-center justify-center z-50 bg-black/50 backdrop-blur-sm"
          onClick={onComplete}
        >
          <motion.div
            initial={{ scale: 0.5, y: 100 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.5, y: 100 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className="bg-gradient-to-br from-yellow-400 to-orange-500 text-white rounded-2xl p-8 max-w-sm mx-4 text-center shadow-2xl"
          >
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.2, type: 'spring', damping: 15 }}
              className="w-16 h-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4"
            >
              {icon || (
                <svg
                  className="w-8 h-8"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              )}
            </motion.div>

            <motion.h3
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="text-xl font-bold mb-2"
            >
              Achievement Unlocked!
            </motion.h3>

            <motion.h4
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.5 }}
              className="text-lg font-semibold mb-2"
            >
              {title}
            </motion.h4>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
              className="text-sm opacity-90"
            >
              {description}
            </motion.p>

            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.6, duration: 0.3 }}
              whileTap={{ scale: 0.95 }}
              onClick={onComplete}
              className="mt-6 px-6 py-2 bg-white text-orange-500 rounded-lg font-semibold hover:bg-opacity-90 transition-colors"
            >
              Awesome!
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Hook for triggering celebrations
export const useCelebration = () => {
  const triggerCardComplete = useCallback((cardTitle?: string) => {
    // Add haptic feedback on mobile
    if ('vibrate' in navigator) {
      navigator.vibrate([50, 100, 50]);
    }

    // Return celebration component props
    return {
      trigger: 'card-complete' as const,
      intensity: 'medium' as const,
      message: cardTitle ? `"${cardTitle}" completed!` : 'Card completed!'
    };
  }, []);

  const triggerMilestone = useCallback((milestone: string) => {
    if ('vibrate' in navigator) {
      navigator.vibrate([100, 50, 100, 50, 100]);
    }

    return {
      trigger: 'milestone' as const,
      intensity: 'high' as const,
      message: milestone
    };
  }, []);

  const triggerStreak = useCallback((count: number) => {
    if ('vibrate' in navigator) {
      navigator.vibrate([75, 25, 75, 25, 75]);
    }

    return {
      trigger: 'streak' as const,
      intensity: 'medium' as const,
      message: `${count} day streak!`
    };
  }, []);

  return {
    triggerCardComplete,
    triggerMilestone,
    triggerStreak
  };
};