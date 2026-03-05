/**
 * ルートレイアウト
 */

import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { Toaster } from '@/components/ui/toaster';
import { Providers } from '@/components/providers/Providers';
import { cn } from '@/lib/utils';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  preload: true,
  fallback: ['system-ui', 'arial', 'sans-serif'],
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'WhyTrace OSS - AI-Powered 5-Why Root Cause Analysis',
  description: 'An open-source AI-powered 5-Why root cause analysis tool with interactive tree visualization. Supports 4M, 5M+1E, SHELL, 4P, SRE analysis frameworks.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#d32f2f' },
    { media: '(prefers-color-scheme: dark)', color: '#d32f2f' },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />

        {/* 印刷用CSS */}
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            @page {
              size: A4;
              margin: 20mm;
            }
            .print\\:hidden {
              display: none !important;
            }
            .hidden.print\\:block {
              display: block !important;
            }
            .react-flow__renderer {
              width: 100% !important;
              height: 600px !important;
            }
            .react-flow__controls,
            .react-flow__background,
            .react-flow__minimap {
              display: none !important;
            }
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
          }
        ` }} />
      </head>
      <body className={cn(inter.className, "bg-neutral-100 text-neutral-900")}>
        <Providers>
          <div className="min-h-screen">
            {children}
          </div>
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
