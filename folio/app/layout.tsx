import type { Metadata, Viewport } from 'next';
import './fonts';
import './globals.css';
import '@/components/resume/resume.css';
import { Toaster } from '@/components/ui/Toast';

export const metadata: Metadata = {
  title: 'Folio — AI-конструктор резюме и портфолио',
  description: 'Резюме A4 с AI-ассистентом, анализом вакансий и сайтом-портфолио.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f4f1ea' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
