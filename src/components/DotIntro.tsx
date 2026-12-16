'use client';

import { useEffect, useRef } from 'react';
import DotPortrait from '@/components/DotPortrait';

// How far you scroll (as a share of the screen height) while the dots fly out.
// DotPortrait uses the same distance for its scatter.
export const REVEAL = 0.8;

// The first screen of the home page: Vedansh's portrait drawn in dots on
// paper, laid over the hero. The hero stays still underneath while you scroll;
// the dots fly out, the paper clears, and the hero is left standing.
export default function DotIntro({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = ref.current;
    if (!wrap) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * REVEAL)));
      wrap.style.setProperty('--dots-p', p.toFixed(3));
      wrap.dataset.gone = p > 0.85 ? 'true' : 'false';
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div ref={ref} id="intro" className="reveal">
      <div className="dot-intro">
        <DotPortrait className="dot-intro-canvas" />
        <div className="dot-intro-art" data-dot-frame />
        <div className="dot-intro-caption">
          <p className="serif dot-intro-name">Vedansh Anand</p>
          <p className="dot-intro-meta">AI · Robotics · Business</p>
        </div>
        <span className="dot-intro-scroll" aria-hidden="true"><span /></span>
      </div>
      <div className="reveal-hold">{children}</div>
      <div className="reveal-room" aria-hidden="true" />
    </div>
  );
}
