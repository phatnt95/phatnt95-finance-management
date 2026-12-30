import type { Metadata } from 'next';
import './globals.css';
import { QueryProvider } from '@/providers/query-client-provider';
import { ThemeProvider } from '@/providers/theme-provider';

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

const themeInitScript = `
(function() {
  try {
    var t = localStorage.getItem('theme');
    var theme = t === 'light' ? 'light' : 'dark';
    var root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.colorScheme = theme;
  } catch (e) {
    document.documentElement.classList.add('dark');
    document.documentElement.style.colorScheme = 'dark';
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased selection:bg-amber-500/30 selection:text-amber-900 dark:selection:text-amber-200">
        <ThemeProvider>
          <QueryProvider>{children}</QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
