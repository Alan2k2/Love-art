import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play } from 'lucide-react';
import FloatingAmbient from './components/FloatingAmbient.jsx';
import WordPortraitCanvas from './components/WordPortraitCanvas.jsx';
import LoveNoteSection from './components/LoveNoteSection.jsx';

const FULL_CMD = 'draw --for you --words "I LOVE YOU"';

export default function App() {
  const [revealed, setRevealed] = useState(false);
  const [typedLen, setTypedLen] = useState(0);

  useEffect(() => {
    if (revealed) return;
    if (typedLen >= FULL_CMD.length) return;
    const t = setTimeout(() => setTypedLen((n) => n + 1), 38);
    return () => clearTimeout(t);
  }, [typedLen, revealed]);

  return (
    <>
      <FloatingAmbient />

      <AnimatePresence>
        {!revealed && (
          <motion.div
            className="intro-overlay"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              className="terminal-window"
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="terminal-chrome">
                <div className="traffic-lights">
                  <span className="tl-dot tl-red" />
                  <span className="tl-dot tl-yellow" />
                  <span className="tl-dot tl-green" />
                </div>
                <span className="terminal-title">~/i-love-you-portrait</span>
                <span className="terminal-title" style={{ opacity: 0 }}>
                  ...
                </span>
              </div>

              <div className="intro-terminal-body">
                <div className="cmd-line">
                  <span className="cmd-prompt">$</span>
                  <span>{FULL_CMD.slice(0, typedLen)}</span>
                  <motion.span
                    className="cmd-cursor"
                    animate={{ opacity: [1, 0, 1] }}
                    transition={{ duration: 0.9, repeat: Infinity }}
                  />
                </div>

                <p className="intro-note">
                  A live animated ASCII portrait drawn in JavaScript with every glowing character
                  spelling <strong>I LOVE YOU</strong>.
                </p>

                <motion.button
                  type="button"
                  className="primary-cta"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setRevealed(true)}
                >
                  <Play size={15} fill="#060805" />
                  <span>RUN PORTRAIT</span>
                </motion.button>
              </div>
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
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <h1 className="hero-heading">And somehow</h1>
            <p className="hero-sub-lime">every letter spells I love you..</p>
          </motion.header>

          <WordPortraitCanvas startDrawing={revealed} />

          <LoveNoteSection />

          <footer className="footer-note">~/i-love-you-portrait · built with react + framer motion</footer>
        </div>
      </main>
    </>
  );
}
