import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Wedding Album AI - Your Perfect Album in Minutes',
  description: 'AI-powered photo curation for wedding albums. Upload thousands of photos, get a beautifully curated album in minutes.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-cream antialiased">
        {children}
      </body>
    </html>
  );
}
