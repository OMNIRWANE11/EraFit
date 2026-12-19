import type { Metadata } from 'next';
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import { BootstrapProvider } from '@/components/layout/BootstrapProvider';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'EraFit Atelier — Generational Styling, Fit Twin Studio & INR Price Finder',
  description:
    'Explore curated 1970s to Modern fashion archives, try tailored looks on your AI Fit Twin studio model, and find the lowest in-stock Indian e-commerce prices in INR.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-[#F6F4EF] font-sans text-[#121212] antialiased selection:bg-[#B85D3B]/15 selection:text-[#121212]">
        <BootstrapProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </BootstrapProvider>
      </body>
    </html>
  );
}
