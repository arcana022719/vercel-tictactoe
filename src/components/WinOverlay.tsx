import React, { useEffect, useRef, useState } from 'react';
import './WinOverlay.css';

type Winner = 'X' | 'O';

interface WinOverlayProps {
  visible: boolean;
  winner: Winner | null;
  onPlayAgain: () => void;
  onClose?: () => void;
}

// No button that runs away on hover and on click/tap
const NoRunawayButton: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const [runaway, setRunaway] = useState(false);
  const [randX, setRandX] = useState(0.5);
  const [randY, setRandY] = useState(0.5);
  const btnRef = useRef<HTMLButtonElement>(null);
  const lastPointerDownTs = useRef<number>(0);

  const triggerRunaway = () => {
    setRandX(Math.random());
    setRandY(Math.random());
    setRunaway(true);
    // Remove runaway after animation
    window.setTimeout(() => setRunaway(false), 400);
  };

  const handleMouseEnter = () => {
    triggerRunaway();
  };

  const handlePointerDown: React.PointerEventHandler<HTMLButtonElement> = (e) => {
    // On tap/click, run away and swallow the event to avoid triggering click
    lastPointerDownTs.current = Date.now();
    e.preventDefault();
    e.stopPropagation();
    triggerRunaway();
  };

  const handleTouchStart: React.TouchEventHandler<HTMLButtonElement> = (e) => {
    // Fallback for older browsers if Pointer Events aren't available
    lastPointerDownTs.current = Date.now();
    e.preventDefault();
    e.stopPropagation();
    triggerRunaway();
  };

  const handleClick: React.MouseEventHandler<HTMLButtonElement> = (e) => {
    // If a click sneaks through right after pointerdown/touchstart, treat it as an escape
    if (Date.now() - lastPointerDownTs.current < 500) {
      e.preventDefault();
      e.stopPropagation();
      triggerRunaway();
      return;
    }
    // Allow keyboard or deliberate activation to proceed
    onClick();
  };

  const handleKeyDown: React.KeyboardEventHandler<HTMLButtonElement> = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      onClick();
    }
  };

  return (
    <button
      ref={btnRef}
      className={"no" + (runaway ? " runaway" : "")}
      style={{
        // Use CSS vars for transform
        ...(runaway ? { ['--rand-x' as any]: randX, ['--rand-y' as any]: randY } : {}),
      } as React.CSSProperties}
      onMouseEnter={handleMouseEnter}
      onPointerDown={handlePointerDown}
      onTouchStart={handleTouchStart}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      No
    </button>
  );
};

const WinOverlay: React.FC<WinOverlayProps> = ({ visible, winner, onPlayAgain, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showSignature, setShowSignature] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'ask' | 'yes' | 'no'>('idle');

  // Fire a small confetti burst when the overlay becomes visible
  useEffect(() => {
    // reset signature visibility whenever visibility changes
    setShowSignature(false);
  setPhase('idle');
    if (!visible || !winner) return;
    const sigTimeout = window.setTimeout(() => setShowSignature(true), 2000);
    return () => window.clearTimeout(sigTimeout);
  }, [visible, winner]);

  // Fire a small confetti burst when the overlay becomes visible (overkill mode)
  useEffect(() => {
    if (!visible || !winner) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
  let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return; // jsdom/no-canvas env
    }
    if (!ctx) return;
  const c = ctx as CanvasRenderingContext2D;

    let raf = 0;
    let running = true;
    const { innerWidth: w = 800, innerHeight: h = 600 } = window;
    canvas.width = w;
    canvas.height = h;

    type P = { x: number; y: number; vx: number; vy: number; c: string; s: number; life: number; rot: number; vr: number; t: number };
    const colors = ['#ec4899', '#f43f5e', '#f97316', '#fb7185', '#ef4444', '#f472b6', '#a855f7', '#22d3ee'];
    const parts: P[] = Array.from({ length: 220 }, () => ({
      x: w / 2,
      y: h / 3,
      vx: (Math.random() - 0.5) * 12,
      vy: Math.random() * -8 - 4,
      c: colors[Math.floor(Math.random() * colors.length)],
      s: Math.random() * 8 + 4,
      life: 0,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.3,
      t: Math.floor(Math.random() * 3), // 0: rect, 1: circle, 2: triangle
    }));

    const gravity = 0.22;
    const drag = 0.995;
    const maxLife = 200; // ~3.3s at 60fps

    const step = () => {
      if (!running) return;
  c.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.life += 1;
        p.vy += gravity;
        p.vx *= drag;
        p.vy *= drag;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;

    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.rot);
    c.fillStyle = p.c;
    c.globalAlpha = Math.max(0, 1 - p.life / maxLife);
        switch (p.t) {
          case 1: // circle
      c.beginPath();
      c.arc(0, 0, p.s * 0.5, 0, Math.PI * 2);
      c.fill();
            break;
          case 2: // triangle
      c.beginPath();
      c.moveTo(0, -p.s * 0.6);
      c.lineTo(-p.s * 0.5, p.s * 0.4);
      c.lineTo(p.s * 0.5, p.s * 0.4);
      c.closePath();
      c.fill();
            break;
          default: // rectangle
      c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6);
        }
    c.restore();
      }
      raf = requestAnimationFrame(step);
    };
    step();

    const timeout = window.setTimeout(() => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
  c.clearRect(0, 0, w, h);
    }, 1800);

    return () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      window.clearTimeout(timeout);
    };
  }, [visible, winner]);
  if (!visible || !winner) return null;

  return (
    <div className="win-overlay" role="dialog" aria-modal="true" aria-label="Love message">
      <canvas ref={canvasRef} className="confetti-canvas" aria-hidden="true" />
      <div className="sparkles" aria-hidden="true" />
      <div className="hearts" aria-hidden="true">
        {Array.from({ length: 40 }).map((_, i) => (
          <span key={i} className="heart" style={{ ['--i' as any]: i }}>
            ❤
          </span>
        ))}
      </div>
      <div className="win-card">
        {onClose && (
          <button className="close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        )}
        <div className="win-sub">Winner: {winner}</div>
  <h2 className="love-title" aria-live="polite">I love you Yumiiiiiiiii</h2>
        <p className="love-sub">Always and forever ♡</p>
        <div className="win-actions">
          {phase === 'idle' && (
            <button
              className="play-again"
              onClick={() => setPhase('ask')}
            >
              Play again
            </button>
          )}
          {phase === 'ask' && (
            <div className="confirm" aria-live="polite">
              <div className="confirm-q">Do you love me?</div>
              <div className="confirm-buttons">
                <button className="yes" onClick={() => {
                  setPhase('yes');
                  window.setTimeout(() => onPlayAgain(), 1600);
                }}>Yes</button>
                <NoRunawayButton onClick={() => setPhase('no')} />
              </div>
            </div>
          )}
          {phase === 'yes' && (
            <div className="confirm-msg yay" aria-live="assertive">yayyyy you can play again. I love you too mwaa ^_^</div>
          )}
          {phase === 'no' && (
            <div className="confirm-msg sad" aria-live="assertive">whyyy? I'm now sad</div>
          )}
        </div>
        {showSignature && (
          <div className="love-signature" aria-live="polite">From Jake</div>
        )}
      </div>
    </div>
  );
};

export default WinOverlay;
