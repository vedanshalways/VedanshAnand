import type { Metadata } from 'next';
import Link from 'next/link';

const RED = '#CC1A1A';
const INK = '#0a0a0a';
const SITE = 'https://www.vedanshanand.com';
const PAGE = `${SITE}/washington-power-outages`;
const PDF = '/washington-power-outages-paper.pdf';
const CODE = 'https://github.com/vedanshalways/washington-power-outages';

const title = 'Predicting where storms cut the power near Seattle';
const description =
  'A research paper by Vedansh Anand. An AI trained on 30 storms ranks which parts of 46 western Washington cities are most likely to lose power.';
const image = {
  url: `${SITE}/paper-share.png`,
  width: 1200,
  height: 627,
  alt: 'Two maps of Renton: the AI’s risk ranking beside where power went out on December 20, 2026',
};

// Link previews (LinkedIn and others) read these, which a bare PDF can't offer.
export const metadata: Metadata = {
  title: `${title} | Vedansh Anand`,
  description,
  authors: [{ name: 'Vedansh Anand', url: SITE }],
  alternates: { canonical: PAGE },
  openGraph: {
    type: 'article',
    url: PAGE,
    siteName: 'Vedansh Anand',
    title,
    description,
    images: [image],
    publishedTime: '2026-12-23',
    authors: ['Vedansh Anand'],
  },
  twitter: { card: 'summary_large_image', title, description, images: [image] },
};

const maps = [
  { src: '/paper-renton-risk.png', label: 'What the AI predicted', note: 'Darker is riskier', alt: 'Map of Renton in 250-meter squares, colored by the AI’s risk ranking' },
  { src: '/paper-renton-outages.png', label: 'What really happened', note: 'Red lost power', alt: 'Map of Renton showing which squares lost power in the December 20, 2026 snowstorm' },
];

const results = [
  { where: '4 cities near Seattle', ai: '0.73', past: '0.72', verdict: 'A tie' },
  { where: '7 more cities nearby', ai: '0.70', past: '0.65', verdict: 'A small lead for the AI' },
  { where: '18 cities farther away', ai: '0.61', past: '0.61', verdict: 'A tie' },
];

export default function PaperPage() {
  return (
    <article className="paper-page">
      <header>
        <p style={{ fontSize: 13, fontWeight: 600, color: RED }}>Research paper · December 23, 2026</p>
        <h1 className="display" style={{ fontSize: 'clamp(2.3rem, 5.4vw, 4.2rem)', color: INK, textWrap: 'balance' }}>{title}</h1>
        <p className="paper-lead">
          Before a storm, can you tell which neighborhoods will lose power? This project split 46 western Washington cities
          into 250-meter squares, trained an AI on 30 storms, and tested it on 9 later ones in cities it had never trained on.
        </p>
        <div className="paper-actions">
          <a href={PDF} className="btn-red btn-hero">Read the paper (PDF)</a>
          <a href={CODE} target="_blank" rel="noopener noreferrer" className="link-red" style={{ fontSize: 15, fontWeight: 600 }}>Code on GitHub →</a>
        </div>
      </header>

      <div className="paper-maps paper-maps-open">
        {maps.map(m => (
          <figure key={m.src}>
            <img src={m.src} alt={m.alt} width={560} height={705} />
            <figcaption>
              <strong>{m.label}</strong>
              <span>{m.note}</span>
            </figcaption>
          </figure>
        ))}
        <p>Renton, December 20, 2026 snowstorm. The AI never trained on Renton.</p>
      </div>

      <section>
        <h2 className="display" style={{ fontSize: 'clamp(1.6rem, 3.2vw, 2.3rem)', color: INK }}>Past outages are hard to beat</h2>
        <p>
          Places that lost power before tend to lose it again. Adding the weather forecast ranked risky areas about as
          well as that history alone, or slightly better. On this scale 0.50 is a coin flip and 1.00 is perfect.
        </p>
        <table className="paper-table">
          <thead>
            <tr><th scope="col">Tested on</th><th scope="col">AI</th><th scope="col">Past outages</th><th scope="col">Result</th></tr>
          </thead>
          <tbody>
            {results.map(r => (
              <tr key={r.where}><th scope="row">{r.where}</th><td>{r.ai}</td><td>{r.past}</td><td>{r.verdict}</td></tr>
            ))}
          </tbody>
        </table>
        <p>
          Two of the AI&apos;s clues used weather from close to storm time by mistake. Taking them out moved these scores
          by 0.01 or less and changed no win or tie. The AI ranks places by risk. It can&apos;t tell how big a storm will be, and it
          isn&apos;t a safety tool.
        </p>
      </section>

      <Link href="/#projects" className="link-muted" style={{ fontSize: 15 }}>← More projects</Link>
    </article>
  );
}
