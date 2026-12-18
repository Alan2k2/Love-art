import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, Search, Download, Sparkles } from 'lucide-react';

const INK_THEMES = {
  classic: {
    label: 'Classic Ink',
    paper: [234, 231, 224],
    ink: [18, 16, 15],
    accent: '#a62639'
  },
  crimson: {
    label: 'Crimson Ink',
    paper: [243, 237, 231],
    ink: [96, 16, 32],
    accent: '#8c1d33'
  },
  noir: {
    label: 'Noir Gold',
    paper: [18, 16, 19],
    ink: [238, 214, 168],
    accent: '#e8c47a'
  }
};

function makeTextSheet(width, height, fontSpec, lineHeight, phrase) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#ffffff';
  ctx.font = fontSpec;
  ctx.textBaseline = 'top';

  let y = 0;
  let row = 0;
  const repeatCount = Math.ceil(width / 40) + 6;
  const fullPhrase = phrase.repeat(repeatCount);

  while (y < height) {
    const offset = (row * 3) % phrase.length;
    const line = fullPhrase.slice(offset);
    ctx.fillText(line, -4, y);
    y += lineHeight;
    row++;
  }

  const { data } = ctx.getImageData(0, 0, width, height);
  const mask = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    mask[i] = data[i * 4] / 255;
  }
  return mask;
}

// Pure JS high-likeness typographic ink portrait renderer (zero photo background)
function renderTypographicPortrait(img, width, height, theme, density) {
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = width;
  srcCanvas.height = height;
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  sctx.drawImage(img, 0, 0, width, height);
  const srcData = sctx.getImageData(0, 0, width, height).data;

  const total = width * height;
  const alpha = new Float32Array(total);
  const gray = new Float32Array(total);

  // Extract grayscale & alpha inside foreground silhouette
  const fgSamples = [];
  for (let i = 0; i < total; i++) {
    const a = srcData[i * 4 + 3] / 255;
    alpha[i] = a;
    const r = srcData[i * 4] / 255;
    const g = srcData[i * 4 + 1] / 255;
    const b = srcData[i * 4 + 2] / 255;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = lum;
    if (a > 0.5 && (i & 3) === 0) {
      fgSamples.push(lum);
    }
  }

  // Percentile auto-contrast so her face, eyes, and smile pop crisply
  fgSamples.sort((a, b) => a - b);
  const lo = fgSamples[Math.floor(fgSamples.length * 0.04)] ?? 0.05;
  const hi = fgSamples[Math.floor(fgSamples.length * 0.96)] ?? 0.95;
  const span = Math.max(0.18, hi - lo);

  // Build 3 crisp typography layers of "I LOVE YOU"
  const scale = width / 960;
  const isFine = density === 'fine';
  const boldSize = Math.round((isFine ? 12.5 : 16) * scale);
  const boldLine = Math.round((isFine ? 11.5 : 15) * scale);
  const medSize = Math.round((isFine ? 11.5 : 15) * scale);
  const medLine = Math.round((isFine ? 11.0 : 14.5) * scale);
  const etchSize = Math.round((isFine ? 10.5 : 13.5) * scale);
  const etchLine = Math.round((isFine ? 10.5 : 13.5) * scale);

  const txtBold = makeTextSheet(
    width,
    height,
    `700 ${boldSize}px "Oswald", Impact, sans-serif`,
    boldLine,
    'I LOVE YOU  '
  );
  const txtMed = makeTextSheet(
    width,
    height,
    `600 ${medSize}px "Playfair Display", Georgia, serif`,
    medLine,
    'I Love You  '
  );
  const txtEtched = makeTextSheet(
    width,
    height,
    `500 ${etchSize}px "Plus Jakarta Sans", Arial, sans-serif`,
    etchLine,
    'i love you  '
  );

  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const octx = outCanvas.getContext('2d');
  const outImg = octx.createImageData(width, height);
  const out = outImg.data;

  const [pr, pg, pb] = theme.paper;
  const [ir, ig, ib] = theme.ink;

  // Approximate phrase count drawn inside the silhouette
  let fgPixelCount = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const a = alpha[i];

      // Subtle archival paper grain
      const grain = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1) * 5 - 2.5;

      if (a < 0.02) {
        out[i * 4] = Math.max(0, Math.min(255, pr + grain));
        out[i * 4 + 1] = Math.max(0, Math.min(255, pg + grain));
        out[i * 4 + 2] = Math.max(0, Math.min(255, pb + grain));
        out[i * 4 + 3] = 255;
        continue;
      }

      fgPixelCount++;

      // Normalized darkness (0 = brightest highlight, 1 = deepest shadow/hair)
      const normL = Math.max(0, Math.min(1, (gray[i] - lo) / span));
      const darkness = 1 - normL;

      // 1. Deep black hair & shadow mass with crisp paper-colored "i love you" etched inside
      const deepMask = Math.max(0, Math.min(1, (darkness - 0.54) / 0.16)) * a;
      const etchedCut = deepMask * txtEtched[i] * 0.8;

      // 2. Editorial black-ink "I LOVE YOU" words on clean paper across face, skin & dress
      const midWeight = Math.max(0, Math.min(1, (darkness - 0.05) / 0.56));
      const textPattern = txtMed[i] * (1 - midWeight) + txtBold[i] * midWeight;
      const inkFromText = textPattern * Math.min(1, 0.26 + darkness * 1.2) * a;

      // 3. Subtle tonal ink depth inside darkest eye/eyebrow/smile creases for razor-sharp likeness
      const creaseDepth = Math.pow(darkness, 2.5) * 0.22 * a;

      const inkAmount = Math.max(
        0,
        Math.min(1, Math.max(deepMask - etchedCut, inkFromText + creaseDepth))
      );

      const inv = 1 - inkAmount;
      out[i * 4] = Math.max(0, Math.min(255, pr * inv + ir * inkAmount + grain * inv));
      out[i * 4 + 1] = Math.max(0, Math.min(255, pg * inv + ig * inkAmount + grain * inv));
      out[i * 4 + 2] = Math.max(0, Math.min(255, pb * inv + ib * inkAmount + grain * inv));
      out[i * 4 + 3] = 255;
    }
  }

  octx.putImageData(outImg, 0, 0);

  const avgPhraseArea = boldLine * (boldSize * 5.2);
  const phraseCount = Math.max(120, Math.round(fgPixelCount / avgPhraseArea));

  return { canvas: outCanvas, phraseCount };
}

export default function WordPortraitCanvas({ startDrawing }) {
  const frameRef = useRef(null);
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const renderedRef = useRef(null);
  const animRef = useRef(null);
  const progressRef = useRef(0);
  const pointerRef = useRef({ active: false, x: 0, y: 0, isTouch: false });

  const [inkTheme, setInkTheme] = useState('classic');
  const [density, setDensity] = useState('fine'); // 'fine' | 'bold'
  const [loupeOn, setLoupeOn] = useState(false);
  const [drawProgress, setDrawProgress] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [phraseCount, setPhraseCount] = useState(0);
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

  const paintFrame = useCallback(
    (progress) => {
      const canvas = canvasRef.current;
      const frame = frameRef.current;
      const rendered = renderedRef.current;
      if (!canvas || !frame || !rendered) return;

      const theme = INK_THEMES[inkTheme];
      const ctx = canvas.getContext('2d');
      const rect = frame.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.25);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Fill clean paper base
      const [pr, pg, pb] = theme.paper;
      ctx.fillStyle = `rgb(${pr},${pg},${pb})`;
      ctx.fillRect(0, 0, rect.width, rect.height);

      // Reveal progressively from her smiling face outward (smooth radial ink bloom)
      if (progress < 0.999) {
        const cx = rect.width * 0.48;
        const cy = rect.height * 0.34;
        const maxR = Math.hypot(rect.width, rect.height) * 0.95;
        const curR = maxR * progress;

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, curR, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(rendered, 0, 0, rect.width, rect.height);
        ctx.restore();
      } else {
        ctx.drawImage(rendered, 0, 0, rect.width, rect.height);
      }

      // 2.8x Magnifying Loupe so she can read every "I LOVE YOU" crystal clear
      const p = pointerRef.current;
      if (loupeOn && p.active) {
        const lensR = Math.min(rect.width, rect.height) * 0.21;
        const zoom = 2.8;
        const lensX = Math.max(lensR + 8, Math.min(rect.width - lensR - 8, p.x));
        const rawY = p.isTouch ? p.y - lensR * 1.18 : p.y;
        const lensY = Math.max(lensR + 8, Math.min(rect.height - lensR - 8, rawY));

        ctx.save();
        ctx.beginPath();
        ctx.arc(lensX, lensY, lensR, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        const srcW = (lensR * 2) / zoom;
        const srcH = (lensR * 2) / zoom;
        const scaleX = rendered.width / rect.width;
        const scaleY = rendered.height / rect.height;

        ctx.fillStyle = `rgb(${pr},${pg},${pb})`;
        ctx.fillRect(lensX - lensR, lensY - lensR, lensR * 2, lensR * 2);

        ctx.drawImage(
          rendered,
          (p.x - srcW / 2) * scaleX,
          (p.y - srcH / 2) * scaleY,
          srcW * scaleX,
          srcH * scaleY,
          lensX - lensR,
          lensY - lensR,
          lensR * 2,
          lensR * 2
        );
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.arc(lensX, lensY, lensR, 0, Math.PI * 2);
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 2.4;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
        ctx.shadowBlur = 14;
        ctx.stroke();
        ctx.restore();
      }
    },
    [inkTheme, loupeOn]
  );

  // Build pure-JS typographic ink portrait & animate reveal
  useEffect(() => {
    if (!imageReady || !imgRef.current || !canvasRef.current || !frameRef.current) return;
    if (!startDrawing) return;

    let cancelled = false;
    const canvas = canvasRef.current;
    const frame = frameRef.current;
    const theme = INK_THEMES[inkTheme];

    const syncCanvasSize = () => {
      const rect = frame.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.25);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    };

    const start = () => {
      if (cancelled) return;
      syncCanvasSize();

      // Render crisp 960x1200 typographic ink artwork in JS
      const { canvas: artCanvas, phraseCount: count } = renderTypographicPortrait(
        imgRef.current,
        960,
        1200,
        theme,
        density
      );
      renderedRef.current = artCanvas;
      setPhraseCount(count);

      progressRef.current = 0;
      setDrawProgress(0);
      setIsFinished(false);

      const durationMs = 2800;
      let startTime = null;

      const tick = (now) => {
        if (cancelled) return;
        if (!startTime) startTime = now;
        const t = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - t, 2.4);
        progressRef.current = eased;
        paintFrame(eased);
        setDrawProgress(t);

        if (t < 1) {
          animRef.current = requestAnimationFrame(tick);
        } else {
          setIsFinished(true);
        }
      };

      animRef.current = requestAnimationFrame(tick);
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(start);
    } else {
      start();
    }

    const handleResize = () => {
      syncCanvasSize();
      paintFrame(progressRef.current);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      cancelled = true;
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
    };
  }, [imageReady, inkTheme, density, replayNonce, startDrawing, paintFrame]);

  useEffect(() => {
    if (isFinished) {
      paintFrame(1);
    }
  }, [loupeOn, isFinished, paintFrame]);

  const updatePointer = (clientX, clientY, isTouch) => {
    if (!frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    pointerRef.current = {
      active: true,
      x: clientX - rect.left,
      y: clientY - rect.top,
      isTouch
    };
    if (loupeOn) paintFrame(progressRef.current);
  };

  const clearPointer = () => {
    pointerRef.current = { active: false, x: 0, y: 0, isTouch: false };
    if (loupeOn) paintFrame(progressRef.current);
  };

  const handleDownload = () => {
    if (!imgRef.current) return;
    const theme = INK_THEMES[inkTheme];
    const { canvas: hiRes } = renderTypographicPortrait(imgRef.current, 1440, 1800, theme, density);

    const ctx = hiRes.getContext('2d');
    const [ir, ig, ib] = theme.ink;
    ctx.font = 'italic 600 28px "Cormorant Garamond", Georgia, serif';
    ctx.fillStyle = `rgba(${ir},${ig},${ib},0.65)`;
    ctx.textAlign = 'center';
    ctx.fillText('Drawn in every word — I Love You ♥', hiRes.width / 2, hiRes.height - 44);

    const link = document.createElement('a');
    link.download = `i-love-you-portrait-${inkTheme}.png`;
    link.href = hiRes.toDataURL('image/png');
    link.click();
  };

  return (
    <motion.section
      className="portrait-stage"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
    >
      <div
        ref={frameRef}
        className={`canvas-frame ${loupeOn ? 'loupe-active' : ''}`}
        onPointerMove={(e) => updatePointer(e.clientX, e.clientY, e.pointerType === 'touch')}
        onPointerDown={(e) => updatePointer(e.clientX, e.clientY, e.pointerType === 'touch')}
        onPointerLeave={clearPointer}
        onPointerUp={() => {
          if (pointerRef.current.isTouch) clearPointer();
        }}
      >
        <canvas
          ref={canvasRef}
          className="portrait-canvas"
          aria-label="Typographic ink portrait drawn purely with the words I Love You"
        />

        <div className="frame-top-bar">
          <div className="stat-pill">
            <span className={`stat-dot ${isFinished ? 'done' : ''}`} />
            <span>
              {isFinished
                ? `${phraseCount.toLocaleString()}+ “I LOVE YOU”s`
                : `Inking… ${Math.round(drawProgress * 100)}%`}
            </span>
          </div>

          {loupeOn && (
            <div className="stat-pill stat-pill-accent">
              <Search size={12} />
              <span>Loupe 2.8×</span>
            </div>
          )}
        </div>

        <AnimatePresence>
          {loupeOn && (
            <motion.div
              className="loupe-hint"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
            >
              Drag over the portrait to read every “I LOVE YOU”
            </motion.div>
          )}
        </AnimatePresence>

        <div className="draw-progress-track">
          <motion.div
            className="draw-progress-fill"
            style={{ scaleX: drawProgress }}
            transition={{ ease: 'linear', duration: 0.05 }}
          />
        </div>
      </div>

      <div className="controls-dock">
        <div className="controls-row">
          <div className="segmented-group" role="tablist" aria-label="Ink style">
            {Object.entries(INK_THEMES).map(([id, item]) => (
              <button
                key={id}
                type="button"
                className={`seg-btn ${inkTheme === id ? 'active' : ''}`}
                onClick={() => setInkTheme(id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="segmented-group" style={{ maxWidth: 162 }} role="tablist" aria-label="Word density">
            {[
              { id: 'fine', label: 'Fine Print' },
              { id: 'bold', label: 'Bold' }
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`seg-btn ${density === item.id ? 'active' : ''}`}
                onClick={() => setDensity(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="action-grid action-grid-3">
          <motion.button
            type="button"
            className="action-btn"
            whileTap={{ scale: 0.94 }}
            onClick={() => setReplayNonce((n) => n + 1)}
          >
            <RotateCcw size={16} />
            <span>Replay Draw</span>
          </motion.button>

          <motion.button
            type="button"
            className={`action-btn ${loupeOn ? 'active' : ''}`}
            whileTap={{ scale: 0.94 }}
            onClick={() => setLoupeOn((v) => !v)}
          >
            <Search size={16} />
            <span>Read Closer</span>
          </motion.button>

          <motion.button
            type="button"
            className="action-btn"
            whileTap={{ scale: 0.94 }}
            onClick={handleDownload}
          >
            <Download size={16} />
            <span>Save Print</span>
          </motion.button>
        </div>

        <div className="dock-tip">
          <Sparkles size={13} />
          <span>100% drawn with JavaScript &amp; “I LOVE YOU” — zero photo background</span>
        </div>
      </div>
    </motion.section>
  );
}
