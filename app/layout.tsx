import type { Metadata } from 'next';
import localFont from 'next/font/local';

import './globals.css';

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
});

const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
});

export const metadata: Metadata = {
  title: 'Aura 2026 — 3D Smart Stadium Ops',
  description:
    'Real-time 3D stadium operations hub for FIFA World Cup 2026. Monitor crowd density, sensor telemetry, and zone alerts live.',
  keywords: ['stadium', 'smart ops', 'FIFA 2026', '3D', 'real-time'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased h-screen w-screen overflow-hidden bg-[#0B1021] m-0 p-0 text-white`}
      >
        {children}
      </body>
    </html>
  );
}
