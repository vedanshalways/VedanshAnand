'use client';

import { useEffect, useRef } from 'react';

// Wraps the opening of the home page. As the letter scrolls up, the page
// colour turns from cream paper to near-black and the letter fades in.
const FROM = [244, 243, 238];
const TO = [13, 14, 13];

export default function IntroFade({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = ref.current;
    if (!wrap) return;
    const letter = wrap.querySelector<HTMLElement>('[data-letter]');
    if (!letter) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const top = letter.getBoundingClientRect().top;
      // 0 while the letter is below 85% of the screen, 1 once it reaches 35%
      const t = Math.min(1, Math.max(0, (vh * 0.85 - top) / (vh * 0.5)));
      const e = t * t * (3 - 2 * t);
      const c = FROM.map((f, i) => Math.round(f + (TO[i] - f) * e));
      wrap.style.setProperty('--intro-bg', `rgb(${c.join(',')})`);
      wrap.style.setProperty('--intro-t', e.toFixed(3));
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

  return <div ref={ref} className="intro">{children}</div>;
}
