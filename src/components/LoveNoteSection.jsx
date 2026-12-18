import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart } from 'lucide-react';

export default function LoveNoteSection() {
  const [heartsSent, setHeartsSent] = useState(0);
  const [bursts, setBursts] = useState([]);

  const handleSendHeart = () => {
    setHeartsSent((c) => c + 1);
    const id = Date.now() + Math.random();
    const newParticles = Array.from({ length: 6 }, (_, i) => ({
      id: `${id}-${i}`,
      x: (Math.random() - 0.5) * 180,
      y: -(65 + Math.random() * 90),
      rotate: (Math.random() - 0.5) * 45,
      scale: 0.75 + Math.random() * 0.7
    }));
    setBursts((prev) => [...prev.slice(-18), ...newParticles]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((item) => !item.id.startsWith(`${id}-`)));
    }, 1150);
  };

  return (
    <motion.div
      className="love-burst-card"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.55 }}
    >
      <p className="love-quote">
        Every glowing character on this screen spells the same thing — <strong>I love you</strong>.
      </p>

      <div style={{ position: 'relative', display: 'inline-flex' }}>
        <motion.button
          type="button"
          className="heart-tap-btn"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.92 }}
          onClick={handleSendHeart}
        >
          <Heart size={15} fill="#ff6b9d" color="#ff6b9d" />
          <span>
            {heartsSent === 0
              ? 'I Love You Too'
              : `${heartsSent} ${heartsSent === 1 ? 'Heart' : 'Hearts'} Sent ♥`}
          </span>
        </motion.button>

        <AnimatePresence>
          {bursts.map((b) => (
            <motion.span
              key={b.id}
              initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
              animate={{ opacity: 0, x: b.x, y: b.y, scale: b.scale, rotate: b.rotate }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1, ease: 'easeOut' }}
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                pointerEvents: 'none',
                color: '#ff6b9d',
                fontSize: '1.15rem'
              }}
            >
              ♥
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
