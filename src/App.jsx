import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Sparkles } from 'lucide-react';
import FloatingAmbient from './components/FloatingAmbient.jsx';
import WordPortraitCanvas from './components/WordPortraitCanvas.jsx';
import LoveNoteSection from './components/LoveNoteSection.jsx';

export default function App() {
  const [revealed, setRevealed] = useState(false);

  return (
    <>
      <FloatingAmbient />

      <AnimatePresence>
        {!revealed && (
          <motion.div
            className="intro-overlay"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              className="intro-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="intro-badge">
                <Sparkles size={13} />
                A Typographic Portrait
              </span>

              <h1 className="intro-title">
                Drawn purely in <em>I Love You</em>
              </h1>

              <p className="intro-subtitle">
                No background photo — every shadow, hair curve, and smile is inked on paper using
                only the words <strong>“I love you”</strong>.
              </p>

              <motion.button
                type="button"
                className="primary-cta"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setRevealed(true)}
              >
                <Heart size={17} fill="#a62639" color="#a62639" />
                <span>Watch It Draw</span>
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="app-shell">
        <div className="content-container">
          <motion.header
            className="hero-header"
            initial={{ opacity: 0, y: -12 }}
            animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: 0.7, delay: 0.15 }}
          >
            <span className="hero-eyebrow">
              <Heart size={12} fill="#a62639" color="#a62639" />
              Fine-Art Calligram · JavaScript
            </span>
            <h1 className="hero-heading">
              You, in every <em>I Love You</em>
            </h1>
            <p className="hero-sub">
              Every line and shade of your silhouette is drawn live with “I LOVE YOU” on textured
              archival paper.
            </p>
          </motion.header>

          <WordPortraitCanvas startDrawing={revealed} />

          <LoveNoteSection />

          <footer className="footer-note">
            Crafted with love · Pure typographic ink on paper
          </footer>
        </div>
      </main>
    </>
  );
}
