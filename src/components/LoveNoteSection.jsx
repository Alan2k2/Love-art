import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Sparkles, PenTool } from 'lucide-react';

const NOTES = [
  {
    icon: PenTool,
    title: 'Pure Ink & Words',
    body: 'There is no photo underneath — every contour of your hair, your eyes, and your smile is drawn purely with the words "I love you".'
  },
  {
    icon: Sparkles,
    title: 'Look Even Closer',
    body: 'Tap "Read Closer" and glide your finger across the portrait to read every single letter curving along your silhouette.'
  },
  {
    icon: Heart,
    title: 'Written Forever',
    body: 'Even thousands of "I love you"s woven into one portrait still feel like only the beginning of everything I feel for you.'
  }
];

export default function LoveNoteSection() {
  const [heartsSent, setHeartsSent] = useState(0);
  const [bursts, setBursts] = useState([]);

  const handleSendHeart = () => {
    setHeartsSent((c) => c + 1);
    const id = Date.now() + Math.random();
    const newParticles = Array.from({ length: 6 }, (_, i) => ({
      id: `${id}-${i}`,
      x: (Math.random() - 0.5) * 180,
      y: -(65 + Math.random() * 95),
      rotate: (Math.random() - 0.5) * 45,
      scale: 0.75 + Math.random() * 0.7
    }));
    setBursts((prev) => [...prev.slice(-18), ...newParticles]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((item) => !item.id.startsWith(`${id}-`)));
    }, 1150);
  };

  return (
    <section className="notes-section">
      <div className="notes-grid">
        {NOTES.map((note, idx) => {
          const Icon = note.icon;
          return (
            <motion.article
              key={note.title}
              className="note-card"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, delay: idx * 0.1 }}
            >
              <div className="note-card-icon">
                <Icon size={17} />
              </div>
              <h3>{note.title}</h3>
              <p>{note.body}</p>
            </motion.article>
          );
        })}
      </div>

      <motion.div
        className="love-burst-card"
        initial={{ opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
      >
        <p className="love-quote">
          “If I had to draw you from memory, I’d still trace your smile with the same three words.”
        </p>

        <div style={{ position: 'relative', display: 'inline-flex' }}>
          <motion.button
            type="button"
            className="heart-tap-btn"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.92 }}
            onClick={handleSendHeart}
          >
            <Heart size={16} fill="#fff9f7" color="#fff9f7" />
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
                animate={{
                  opacity: 0,
                  x: b.x,
                  y: b.y,
                  scale: b.scale,
                  rotate: b.rotate
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1, ease: 'easeOut' }}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  pointerEvents: 'none',
                  color: '#a62639',
                  fontSize: '1.15rem'
                }}
              >
                ♥
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
      </motion.div>
    </section>
  );
}
