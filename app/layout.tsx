import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Fishtank Sandbox',
  description: 'AI-powered 3D world sandbox',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
