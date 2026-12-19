import type { Metadata } from 'next';
import { BootstrapProvider } from '@/components/layout/BootstrapProvider';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import './globals.css';

export const metadata: Metadata = {
  title: 'EraFit — Generational Fashion Styling, AI Model Studio & INR Price Comparison',
  description:
    'Explore 1970s to Modern fashion eras, try outfits on diverse AI fashion models or your own Fit Twin, and compare cheapest in-stock Indian e-commerce prices in INR.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background font-sans text-foreground">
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
