import type { Metadata } from 'next';
import { Alata, Staatliches } from 'next/font/google';
import './globals.css';

/* The same two faces as allanasp.dk, served from this site */
const alata = Alata({ variable: '--font-body', weight: '400', subsets: ['latin'] });
const staatliches = Staatliches({ variable: '--font-display', weight: '400', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Nodelinjer · Allan Asp',
  description:
    'Fem nodelinjer, der bøjer sig efter musikken og bliver til rillerne på en plade. En demo med WebGL, GSAP og Web Audio i Next.js.'
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="da" className={`${alata.variable} ${staatliches.variable}`}>
      <body>{children}</body>
    </html>
  );
}
