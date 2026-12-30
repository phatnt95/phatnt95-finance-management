import type { Metadata } from 'next';
import './globals.css';
import { QueryProvider } from '@/providers/query-client-provider';

export const metadata: Metadata = {
  title: 'Finance Management | Quản lý Tài chính Cá nhân',
  description:
    'Theo dõi và quản lý tài chính cá nhân: ví tiền, danh mục thu chi, giao dịch và báo cáo tổng quan.',
  icons: {
    icon: '/favicon.png',
    shortcut: '/favicon.png',
    apple: '/favicon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="antialiased selection:bg-amber-500/30 selection:text-amber-200">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
