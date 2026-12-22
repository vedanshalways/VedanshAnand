'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { World } from './world';
import { honors } from './content';

export default function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [ready, setReady] = useState(false);
  const [driving, setDriving] = useState(false);
  const [award, setAward] = useState<number | null>(null);
  const [near, setNear] = useState<{ name: string; href?: string }>({ name: '' });

  useEffect(() => {
    let gone = false;
    const root = document.documentElement;
    const flat = () => root.classList.add('flat');
    import('./world')
      .then(({ createWorld }) => {
        if (gone || !canvas.current) return;
        world.current = createWorld({
          canvas: canvas.current,
          reduce: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onReady: () => { root.classList.add('world'); setReady(true); },
          onNear: (_i, name, href) => setNear({ name, href }),
          onAward: setAward,
        });
        if (process.env.NODE_ENV !== 'production') (window as unknown as { world3d: World }).world3d = world.current;
      })
      .catch(err => { console.error(err); flat(); }); // no WebGL: fall back to plain sections with pictures
    const open = (e: Event) => setAward((e as CustomEvent<number>).detail);
    window.addEventListener('open-award', open);
    return () => {
      gone = true;
      window.removeEventListener('open-award', open);
      world.current?.destroy();
      world.current = null;
      root.classList.remove('world', 'flat', 'driving');
    };
  }, []);

  useEffect(() => { if (award !== null) dialog.current?.showModal(); }, [award]);

  const drive = useCallback((on: boolean) => {
    const w = world.current;
    if (!w) return;
    if (!on) {
      const stop = document.querySelectorAll<HTMLElement>('[data-stop]')[w.nearest()];
      const r = stop?.getBoundingClientRect();
      if (r) window.scrollTo({ top: r.top + window.scrollY + r.height / 2 - window.innerHeight / 2, behavior: 'instant' });
    }
    document.documentElement.classList.toggle('driving', on);
    document.querySelector('.copy-layer')?.toggleAttribute('inert', on);
    w.setDriving(on);
    setDriving(on);
  }, []);

  useEffect(() => {
    if (!driving) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') drive(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [driving, drive]);

  // touch stick
  const knob = useRef<HTMLSpanElement>(null);
  const stick = (e: React.PointerEvent<HTMLDivElement>) => {
    const w = world.current;
    if (!w) return;
    const end = e.type === 'pointerup' || e.type === 'pointercancel';
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    else if (!end && !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect();
    let x = end ? 0 : (e.clientX - r.left - r.width / 2) / (r.width / 2);
    let y = end ? 0 : (e.clientY - r.top - r.height / 2) / (r.height / 2);
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    w.input.f = -y;
    w.input.t = -x;
    if (knob.current) knob.current.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
  };

  const h = award === null ? null : honors[award];

  return (
    <>
      <canvas ref={canvas} className="stage" aria-hidden="true" />
      {ready && (
        <div className="hud">
          {driving && (
            <p className="hud-hint" aria-live="polite">
              {near.name ? <strong>{near.name}</strong> : <span className="hud-keys">Arrow keys or WASD to drive</span>}
              {near.href && <a href={near.href} target="_blank" rel="noopener noreferrer">Open site</a>}
            </p>
          )}
          <button type="button" className="hud-drive" aria-pressed={driving} onClick={e => { e.currentTarget.blur(); drive(!driving); }}>
            {driving ? 'Back to scrolling' : 'Drive the robot'}
          </button>
        </div>
      )}
      {driving && (
        <div className="stick" onPointerDown={stick} onPointerMove={stick} onPointerUp={stick} onPointerCancel={stick} aria-hidden="true">
          <span ref={knob} />
        </div>
      )}
      <dialog ref={dialog} className="award-view" aria-label={h?.award} onClose={() => setAward(null)} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        {h && (
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={h.image} alt={`${h.award}, ${h.issuer}`} />
            <p><strong>{h.award}</strong><span>{h.issuer}, {h.date}</span></p>
            <button type="button" onClick={() => dialog.current?.close()}>Close</button>
          </div>
        )}
      </dialog>
    </>
  );
}
