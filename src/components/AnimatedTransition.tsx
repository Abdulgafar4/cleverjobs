import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useLocation, useNavigationType } from 'react-router-dom';

interface AnimatedTransitionProps {
  children: React.ReactNode;
  className?: string;
}

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

const AnimatedTransition: React.FC<AnimatedTransitionProps> = ({ children, className = '' }) => {
  const reduceMotion = useReducedMotion();
  const navigationType = useNavigationType();
  const { key } = useLocation();
  // Back/forward slides in from the side, forward navigation rises; decided once, on mount.
  const [isReturning] = useState(() => navigationType === 'POP' && key !== 'default');
  const offset = isReturning ? { x: -12, y: 0 } : { x: 0, y: 6 };

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, ...offset }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{
        opacity: { duration: 0.2, ease: 'easeOut' },
        default: { duration: 0.4, ease: EASE_OUT_EXPO },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export default AnimatedTransition;
