import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SoA 2022 — Defence Accommodation Reference',
  description: 'Scales of Accommodation for Defence Services 2022 — Search and AI Query Tool',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
