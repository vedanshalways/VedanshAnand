'use client';

export default function AwardButton({ index, children }: { index: number; children: React.ReactNode }) {
  return (
    <button type="button" className="award-row" onClick={() => window.dispatchEvent(new CustomEvent('open-award', { detail: index }))}>
      {children}
    </button>
  );
}
