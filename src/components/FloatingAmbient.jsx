import React from 'react';
import { motion } from 'framer-motion';

const SYMBOLS = [
  { id: 1, x: '9%', ch: '♥', delay: 0, duration: 12 },
  { id: 2, x: '26%', ch: '+', delay: 2.4, duration: 14 },
  { id: 3, x: '52%', ch: '♥', delay: 4.1, duration: 13 },
  { id: 4, x: '76%', ch: '*', delay: 1.3, duration: 15 },
  { id: 5, x: '91%', ch: '♥', delay: 3.2, duration: 11.5 }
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
      {SYMBOLS.map((s) => (
        <motion.span
          key={s.id}
          initial={{ y: '104vh', opacity: 0 }}
          animate={{ y: '-8vh', opacity: [0, 0.25, 0.14, 0] }}
          transition={{ duration: s.duration, delay: s.delay, repeat: Infinity, ease: 'linear' }}
          style={{
            position: 'absolute',
            left: s.x,
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            color: s.ch === '♥' ? '#ff6b9d' : '#a3f73a'
          }}
        >
          {s.ch}
        </motion.span>
      ))}
    </div>
  );
}
