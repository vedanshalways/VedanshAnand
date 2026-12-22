import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';

const sans = localFont({ src: '../fonts/dm-sans.woff2', weight: '100 1000', variable: '--font-sans' });
const display = localFont({ src: '../fonts/bricolage-grotesque.woff2', weight: '200 800', variable: '--font-display' });

export const metadata: Metadata = {
  title: 'Vedansh Anand',
  description: 'Personal portfolio of Vedansh Anand. Developer, Founder, Builder',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body>
        <div className="site-wrap">
          <Nav />
          <main>{children}</main>
          <Footer />
        </div>
        <Analytics />
      </body>
    </html>
  );
}
