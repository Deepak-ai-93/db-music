import type { Metadata, Viewport } from 'next';
import { Manrope, DM_Sans, JetBrains_Mono } from 'next/font/google';
import { PwaProvider } from '@/components/PwaProvider';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-manrope',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'MUSIQ — High-Fidelity Local Audio Player',
  description:
    'Your music. Your world. A luxury dark-mode audio player for lossless local tracks, curated playlists, real-time queue control, and offline listening.',
  manifest: '/manifest.webmanifest',
  applicationName: 'MUSIQ',
  icons: [
    { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
  ],
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'MUSIQ',
  },
  openGraph: {
    title: 'MUSIQ — High-Fidelity Local Audio Player',
    description:
      'Your music. Your world. A luxury dark-mode audio player for lossless local tracks, curated playlists, real-time queue control, and offline listening.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MUSIQ — High-Fidelity Local Audio Player',
    description:
      'Your music. Your world. A luxury dark-mode audio player for lossless local tracks, curated playlists, real-time queue control, and offline listening.',
  },
};

export const viewport: Viewport = {
  themeColor: '#131313',
  colorScheme: 'dark',
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`dark ${manrope.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        className="font-sans bg-surface text-on-surface antialiased min-h-dvh selection:bg-primary-container selection:text-surface"
        suppressHydrationWarning
      >
        {children}
        <PwaProvider />
      </body>
    </html>
  );
}
