import type { Metadata } from 'next';
import { fontFaceCSS } from '@/lib/fonts';
import './globals.css';

export const metadata: Metadata = {
  title: 'Usta Studio — конструктор сайтов',
  description: 'Визуальный конструктор сайтов и мини-CMS на RU/UZ',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <style dangerouslySetInnerHTML={{ __html: fontFaceCSS('/fonts/') }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
