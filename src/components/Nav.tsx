'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const links = [
  { label: 'Projects', id: 'projects' },
  { label: 'About', id: 'about' },
  { label: 'Activities', id: 'activities' },
  { label: 'Awards', id: 'awards' },
  { label: 'Contact', id: 'contact' },
];

export default function Nav() {
  const isHome = usePathname() === '/';
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('top');

  useEffect(() => {
    const onScroll = () => {
      // Active section = the last one whose top has passed the middle of the viewport.
      let current = 'top';
      const mid = window.innerHeight * 0.5;
      for (const { id } of links) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= mid) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <nav className={`bar${open ? ' is-open' : ''}`}>
      <div className="bar-in">
        <Link href="/#top" onClick={() => setOpen(false)} className="bar-home">
          <Image src="/Vedanshanand logo.png" alt="" width={36} height={36} loading="eager" style={{ height: 36, width: 'auto' }} />
          <span className="display">Vedansh Anand</span>
        </Link>
        <button type="button" className="bar-toggle" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-controls="bar-links">
          {open ? 'Close' : 'Menu'}
        </button>
        <ul id="bar-links" className="bar-links">
          {links.map(({ label, id }) => (
            <li key={id}>
              <Link href={`/#${id}`} onClick={() => setOpen(false)} aria-current={isHome && active === id ? 'true' : undefined}>{label}</Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
