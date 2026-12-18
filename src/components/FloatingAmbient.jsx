import React from 'react';
import { motion } from 'framer-motion';

const PARTICLES = [
  { id: 1, x: '8%', size: 11, delay: 0, duration: 12 },
  { id: 2, x: '24%', size: 9, delay: 2.5, duration: 14 },
  { id: 3, x: '48%', size: 12, delay: 4.2, duration: 13 },
  { id: 4, x: '72%', size: 10, delay: 1.5, duration: 15 },
  { id: 5, x: '90%', size: 11, delay: 3.4, duration: 11.5 }
];

export default function FloatingAmbient() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: 0
      }}
    >
      {PARTICLES.map((p) => (
        <motion.span
          key={p.id}
          initial={{ y: '104vh', opacity: 0, scale: 0.75 }}
          animate={{
            y: '-8vh',
            opacity: [0, 0.22, 0.14, 0],
            scale: [0.75, 1, 0.85],
            x: [0, 12, -10, 4]
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: 'easeInOut'
          }}
          style={{
            position: 'absolute',
            left: p.x,
            fontSize: p.size,
            color: p.id % 2 === 0 ? '#181615' : '#a62639'
          }}
        >
          ♥
        </motion.span>
      ))}
    </div>
  );
}
