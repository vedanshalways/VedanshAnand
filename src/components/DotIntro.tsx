'use client';

import { useEffect, useRef } from 'react';
import DotPortrait from '@/components/DotPortrait';

// The first screen of the home page: Vedansh's portrait drawn in dots on paper.
// It stays pinned while you scroll: the dots scatter and the regular hero
// slides up over the paper.
export default function DotIntro() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = ref.current;
    if (!wrap) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / window.innerHeight));
      wrap.style.setProperty('--dots-p', p.toFixed(3));
      wrap.dataset.gone = p > 0.7 ? 'true' : 'false';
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
    <div ref={ref} id="intro" className="dot-intro">
      <div className="dot-intro-stage">
        <DotPortrait className="dot-intro-canvas" />
        <div className="dot-intro-art" data-dot-frame />
        <div className="dot-intro-caption">
          <p className="serif dot-intro-name">Vedansh Anand</p>
          <p className="dot-intro-meta">AI · Robotics · Business</p>
        </div>
        <a href="#top" className="dot-intro-scroll" aria-label="Scroll down"><span /></a>
      </div>
    </div>
  );
}
