import type { Metadata } from 'next';
import { BootstrapProvider } from '@/components/layout/BootstrapProvider';
import { Navbar } from '@/components/layout/Navbar';
import './globals.css';

export const metadata: Metadata = {
  title: 'EraFit — Generational Fashion Styling, 3D Try-On & INR Price Comparison',
  description:
    'Explore 1970s to Modern fashion eras, resize a parametric 3D mannequin to your proportions, and compare cheapest in-stock Indian e-commerce prices in INR.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background font-sans text-foreground">
        <BootstrapProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
          </div>
        </BootstrapProvider>
      </body>
    </html>
  );
}
