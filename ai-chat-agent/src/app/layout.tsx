import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Good Influence AI - Lead Agent Console',
  description: 'Manage chat agents, knowledge bases, and captured leads.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
