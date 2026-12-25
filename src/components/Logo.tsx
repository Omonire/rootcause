import { motion } from 'motion/react';

interface LogoProps {
  size?: number;
  animated?: boolean;
}

export function Logo({ size = 32, animated = false }: LogoProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="72 22" strokeDashoffset="14" opacity="0.9" />
      <circle cx="20" cy="20" r="9" stroke="currentColor" strokeWidth="1.5" opacity="0.35" />
      <motion.circle
        cx="31.5"
        cy="10.5"
        r="4"
        fill="currentColor"
        animate={animated ? { scale: [0.7, 1.15, 1], opacity: [0.5, 1] } : undefined}
        transition={{ duration: 1.2, repeat: animated ? Infinity : 0, repeatType: 'reverse', ease: 'easeInOut' }}
        style={{ transformOrigin: '31.5px 10.5px' }}
      />
      <circle cx="20" cy="20" r="3" fill="currentColor" />
    </svg>
  );
}
