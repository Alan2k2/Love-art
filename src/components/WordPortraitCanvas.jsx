import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Pause, Play, Download } from 'lucide-react';

const LOVE_PHRASE = 'I LOVE YOU ';
const ASCII_RAMP = ' .:-=+*?708@';
const SCRAMBLE_CHARS = '.:-=+*?708@ILOVEYOU';

function mapColor(r, g, b, lum, colorMode) {
  if (colorMode === 'rose') {
    const nr = Math.min(255, Math.round(95 + lum * 160));
    const ng = Math.min(255, Math.round(25 + Math.pow(lum, 1.45) * 195));
    const nb = Math.min(255, Math.round(55 + Math.pow(lum, 1.25) * 185));
    return [nr, ng, nb];
  }
  if (colorMode === 'lime') {
    const nr = Math.min(255, Math.round(25 + Math.pow(lum, 1.4) * 175));
    const ng = Math.min(255, Math.round(70 + lum * 185));
    const nb = Math.min(255, Math.round(15 + Math.pow(lum, 2.0) * 120));
    return [nr, ng, nb];
  }

  // 'color': vivid OLED-ready true colors (warm skin & golden dress popping on pitch black)
  const gr = Math.min(255, Math.pow(r / 255, 0.85) * 255);
  const gg = Math.min(255, Math.pow(g / 255, 0.85) * 255);
  const gb = Math.min(255, Math.pow(b / 255, 0.85) * 255);
  const avg = (gr + gg + gb) / 3;
  const sat = 1.28;
  return [
    Math.max(0, Math.min(255, Math.round(avg + (gr - avg) * sat))),
    Math.max(0, Math.min(255, Math.round(avg + (gg - avg) * sat))),
    Math.max(0, Math.min(255, Math.round(avg + (gb - avg) * sat)))
  ];
}

function buildAsciiGrid(img, cols, rows, colorMode) {
  const off = document.createElement('canvas');
  off.width = cols;
  off.height = rows;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, cols, rows);
  const { data } = ctx.getImageData(0, 0, cols, rows);

  const cells = new Array(cols * rows);
  let loveCursor = 0;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const idx = row * cols + col;
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const a = data[p + 3] / 255;

      const rawLum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      // Enhance contrast slightly so eyes, smile & highlights glow like the reel
      const lum = Math.max(0, Math.min(1, Math.pow(rawLum, 0.92)));
      const [cr, cg, cb] = mapColor(r, g, b, lum, colorMode);

      const asciiIdx = Math.min(ASCII_RAMP.length - 1, Math.floor(lum * ASCII_RAMP.length));
      const asciiChar = ASCII_RAMP[asciiIdx];

      const loveChar = LOVE_PHRASE[loveCursor % LOVE_PHRASE.length];
      if (a > 0.2) loveCursor++;

      // Deterministic seed per cell for smooth shimmering
      const seed = Math.sin(col * 12.9898 + row * 78.233) * 43758.5453;
      const rand = seed - Math.floor(seed);

      cells[idx] = {
        col,
        row,
        a,
        lum,
        r: cr,
        g: cg,
        b: cb,
        asciiChar,
        loveChar,
        rand
      };
    }
  }

  return { cells, cols, rows };
}

export default function WordPortraitCanvas({ startDrawing }) {
  const frameRef = useRef(null);
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const gridRef = useRef(null);
  const animRef = useRef(null);
  const startTimeRef = useRef(null);
  const pointerRef = useRef({ active: false, x: -999, y: -999 });

  const [charMode, setCharMode] = useState('love'); // 'love' | 'ascii'
  const [colorMode, setColorMode] = useState('color'); // 'color' | 'rose' | 'lime'
  const [isPaused, setIsPaused] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = '/portrait-cutout.png?v=4';
    img.onload = () => {
      imgRef.current = img;
      setImageReady(true);
    };
  }, []);

  const renderCanvasFrame = useCallback(
    (ctx, width, height, grid, elapsedSec) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      if (!grid) return;

      const { cells, cols, rows } = grid;
      const cellW = width / cols;
      const cellH = height / rows;
      const fontSize = Math.max(5.5, cellH * 1.02);

      ctx.font = `700 ${fontSize.toFixed(1)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Top-to-bottom Matrix decode sweep over first 2.3 seconds
      const revealRow = Math.min(rows + 8, (elapsedSec / 2.3) * (rows + 8));
      const p = pointerRef.current;
      const glowR = Math.min(width, height) * 0.17;

      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        if (cell.row > revealRow) continue;

        const x = (cell.col + 0.5) * cellW;
        const y = (cell.row + 0.5) * cellH;
        const distFromWave = revealRow - cell.row;

        // Subtle animated background ASCII dust (like the reel's dark terminal ambiance!)
        if (cell.a < 0.14) {
          const twinkle = Math.sin(elapsedSec * 1.8 + cell.rand * 25 + cell.col * 0.15);
          if (twinkle > 0.55) {
            const bgChars = '.:-=+?';
            const bgChar = bgChars[Math.floor((cell.rand * 10 + elapsedSec * 0.6) % bgChars.length)];
            const bgAlpha = (twinkle - 0.55) * 0.24;
            ctx.fillStyle =
              colorMode === 'lime'
                ? `rgba(163,247,58,${bgAlpha.toFixed(2)})`
                : colorMode === 'rose'
                  ? `rgba(255,107,157,${bgAlpha.toFixed(2)})`
                  : `rgba(140,145,160,${bgAlpha.toFixed(2)})`;
            ctx.fillText(bgChar, x, y);
          }
          continue;
        }

        // Living diagonal shimmer wave across her portrait (matches frame_55 -> frame_72!)
        const wave = Math.sin(cell.col * 0.085 + cell.row * 0.055 - elapsedSec * 2.5);
        const shimmer = 0.88 + wave * 0.16;

        // Determine character
        let ch;
        if (distFromWave < 5 && elapsedSec < 2.6) {
          // Leading decode edge scrambles live before snapping into place
          const scIdx = Math.floor((elapsedSec * 30 + cell.rand * 50) % SCRAMBLE_CHARS.length);
          ch = SCRAMBLE_CHARS[scIdx];
        } else if (charMode === 'ascii') {
          // Subtle living character flicker on high-shimmer crests
          if (wave > 0.92 && cell.lum > 0.25) {
            const shifted = Math.min(
              ASCII_RAMP.length - 1,
              Math.max(1, Math.floor(cell.lum * ASCII_RAMP.length) + (cell.rand > 0.5 ? 1 : -1))
            );
            ch = ASCII_RAMP[shifted];
          } else {
            ch = cell.asciiChar;
          }
        } else {
          // 'love' mode: bright & midtone portrait pixels use "I LOVE YOU ", dark hair shadows use crisp ASCII
          if (cell.lum < 0.18) {
            ch = cell.lum < 0.08 ? ':' : '-';
          } else {
            ch = cell.loveChar === ' ' ? (cell.lum > 0.55 ? '♥' : '·') : cell.loveChar;
          }
        }

        let r = Math.min(255, Math.round(cell.r * shimmer));
        let g = Math.min(255, Math.round(cell.g * shimmer));
        let b = Math.min(255, Math.round(cell.b * shimmer));
        let alpha = Math.min(1, (0.28 + cell.lum * 0.82) * cell.a);

        // Bright neon flash on the leading decode scanline
        if (distFromWave < 3.5 && elapsedSec < 2.6) {
          const spark = 1 - distFromWave / 3.5;
          r = Math.min(255, Math.round(r + (163 - r) * spark * 0.65));
          g = Math.min(255, Math.round(g + (247 - g) * spark * 0.65));
          b = Math.min(255, Math.round(b + (58 - b) * spark * 0.65));
          alpha = Math.min(1, alpha + spark * 0.45);
        }

        // Interactive pointer/touch glow ripple
        if (p.active) {
          const d = Math.hypot(x - p.x, y - p.y);
          if (d < glowR) {
            const boost = (1 - d / glowR) * 0.6;
            r = Math.min(255, Math.round(r + (255 - r) * boost));
            g = Math.min(255, Math.round(g + (230 - g) * boost));
            b = Math.min(255, Math.round(b + (240 - b) * boost));
            alpha = Math.min(1, alpha + boost * 0.4);
          }
        }

        ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(2)})`;
        ctx.fillText(ch, x, y);
      }
    },
    [charMode, colorMode]
  );

  // Build grid & start continuous live animation loop
  useEffect(() => {
    if (!imageReady || !imgRef.current || !canvasRef.current || !frameRef.current) return;
    if (!startDrawing) return;

    const canvas = canvasRef.current;
    const frame = frameRef.current;
    const ctx = canvas.getContext('2d');

    const syncGrid = () => {
      const rect = frame.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isMobile = rect.width < 430;
      const cols = isMobile ? 64 : 86;
      const rows = Math.round(cols * 1.08);
      gridRef.current = buildAsciiGrid(imgRef.current, cols, rows, colorMode);
    };

    syncGrid();
    startTimeRef.current = null;

    let pausedElapsed = 3.0;
    const tick = (now) => {
      if (!startTimeRef.current) startTimeRef.current = now;
      const elapsedSec = isPaused ? pausedElapsed : (now - startTimeRef.current) / 1000;
      pausedElapsed = elapsedSec;

      const rect = frame.getBoundingClientRect();
      renderCanvasFrame(ctx, rect.width, rect.height, gridRef.current, elapsedSec);

      if (!isPaused) {
        animRef.current = requestAnimationFrame(tick);
      }
    };

    animRef.current = requestAnimationFrame(tick);

    const handleResize = () => {
      syncGrid();
      const rect = frame.getBoundingClientRect();
      renderCanvasFrame(ctx, rect.width, rect.height, gridRef.current, pausedElapsed);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
    };
  }, [imageReady, colorMode, charMode, isPaused, replayNonce, startDrawing, renderCanvasFrame]);

  const updatePointer = (clientX, clientY) => {
    if (!frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    pointerRef.current = {
      active: true,
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const clearPointer = () => {
    pointerRef.current = { active: false, x: -999, y: -999 };
  };

  const handleDownload = () => {
    if (!imgRef.current) return;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = 1080;
    exportCanvas.height = 1350;
    const ectx = exportCanvas.getContext('2d');
    const hiGrid = buildAsciiGrid(imgRef.current, 92, 99, colorMode);
    renderCanvasFrame(ectx, exportCanvas.width, exportCanvas.height, hiGrid, 5.0);

    const link = document.createElement('a');
    link.download = `i-love-you-ascii-${charMode}-${colorMode}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  };

  return (
    <motion.section
      className="portrait-stage"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="portrait-terminal">
        <div className="terminal-chrome">
          <div className="traffic-lights">
            <span className="tl-dot tl-red" />
            <span className="tl-dot tl-yellow" />
            <span className="tl-dot tl-green" />
          </div>
          <span className="terminal-title">~/i-love-you-portrait</span>
          <span className="terminal-title" style={{ opacity: 0.55 }}>
            {charMode === 'love' ? 'I LOVE YOU' : 'ASCII'}
          </span>
        </div>

        <div
          ref={frameRef}
          className="canvas-frame"
          onPointerMove={(e) => updatePointer(e.clientX, e.clientY)}
          onPointerDown={(e) => updatePointer(e.clientX, e.clientY)}
          onPointerLeave={clearPointer}
          onPointerUp={clearPointer}
        >
          <canvas
            ref={canvasRef}
            className="portrait-canvas"
            aria-label="Animated ASCII portrait drawn with the words I Love You"
          />
        </div>

        <div className="frame-status-bar">
          <span className="live-indicator">
            <span className={`live-dot ${isPaused ? 'paused' : ''}`} />
            {isPaused ? 'PAUSED' : 'LIVE RENDERING'}
          </span>
          <span>touch / hover to glow</span>
        </div>
      </div>

      {/* Controls Dock */}
      <div className="controls-dock">
        <div className="controls-row">
          <div className="segmented-group" role="tablist" aria-label="Character set">
            <button
              type="button"
              className={`seg-btn ${charMode === 'love' ? 'active' : ''}`}
              onClick={() => setCharMode('love')}
            >
              I LOVE YOU
            </button>
            <button
              type="button"
              className={`seg-btn ${charMode === 'ascii' ? 'active' : ''}`}
              onClick={() => setCharMode('ascii')}
            >
              ASCII (@80?+)
            </button>
          </div>

          <div className="segmented-group" role="tablist" aria-label="Color theme">
            {[
              { id: 'color', label: 'Color' },
              { id: 'rose', label: 'Rose' },
              { id: 'lime', label: 'Matrix' }
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`seg-btn ${colorMode === item.id ? 'active' : ''}`}
                onClick={() => setColorMode(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="action-grid">
          <motion.button
            type="button"
            className="action-btn"
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              setIsPaused(false);
              setReplayNonce((n) => n + 1);
            }}
          >
            <RotateCcw size={14} />
            <span>Replay</span>
          </motion.button>

          <motion.button
            type="button"
            className={`action-btn ${isPaused ? 'active' : ''}`}
            whileTap={{ scale: 0.94 }}
            onClick={() => setIsPaused((p) => !p)}
          >
            {isPaused ? <Play size={14} /> : <Pause size={14} />}
            <span>{isPaused ? 'Resume' : 'Pause'}</span>
          </motion.button>

          <motion.button
            type="button"
            className="action-btn"
            whileTap={{ scale: 0.94 }}
            onClick={handleDownload}
          >
            <Download size={14} />
            <span>Save PNG</span>
          </motion.button>
        </div>
      </div>
    </motion.section>
  );
}
