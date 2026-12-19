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
  title: 'EraFit — Noir Atelier | Generational Styling, Fit Twin Studio & INR Finder',
  description:
    'Luxury night-mode generational styling studio across 1970s to Modern fashion, interactive AI Fit Twin try-on, and live Indian e-commerce INR price comparison.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable} dark`}>
      <body className="min-h-screen bg-[#09090B] font-sans text-[#F5F1E8] antialiased selection:bg-[#D8B979]/25 selection:text-[#F5F1E8]">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[520px]"
          style={{
            background:
              'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(216, 185, 121, 0.06), transparent 72%)',
          }}
        />
        <BootstrapProvider>
          <div className="relative z-10 flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </BootstrapProvider>
      </body>
    </html>
  );
}
