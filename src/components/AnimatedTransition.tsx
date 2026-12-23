import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useLocation, useNavigationType } from 'react-router-dom';

interface AnimatedTransitionProps {
  children: React.ReactNode;
  className?: string;
}

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
const SLIDE_DISTANCE = 48;

const AnimatedTransition: React.FC<AnimatedTransitionProps> = ({ children, className = '' }) => {
  const reduceMotion = useReducedMotion();
  const navigationType = useNavigationType();
  const { key } = useLocation();
  // New pages slide in from the right, going back slides in from the left; decided once, on mount.
  const [offset] = useState(() => {
    if (key === 'default') return 0; // first page of the visit only fades
    return navigationType === 'POP' ? -SLIDE_DISTANCE : SLIDE_DISTANCE;
  });

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, x: offset }}
      animate={{ opacity: 1, x: 0 }}
      transition={{
        opacity: { duration: 0.25, ease: 'easeOut' },
        x: { duration: 0.45, ease: EASE_OUT_EXPO },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export default AnimatedTransition;
