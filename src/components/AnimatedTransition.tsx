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
  // Going back or forward should feel instant; decided once, when the page mounts.
  const [skip] = useState(() => !!reduceMotion || (navigationType === 'POP' && key !== 'default'));

  return (
    <motion.div
      initial={skip ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        opacity: { duration: 0.2, ease: 'easeOut' },
        y: { duration: 0.4, ease: EASE_OUT_EXPO },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export default AnimatedTransition;
