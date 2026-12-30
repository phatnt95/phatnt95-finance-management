'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { TransactionResponse, UserResponse } from '@finance/shared-types';
import {
  ArrowLeftRight,
  LayoutDashboard,
  Loader2,
  LogOut,
  Plus,
  Tags,
  Wallet,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import { TransactionModal } from '@/components/TransactionModal';

interface AppShellContextValue {
  user: UserResponse;
  openCreateTransaction: (defaultWalletId?: string) => void;
  openEditTransaction: (transaction: TransactionResponse) => void;
}

const AppShellContext = createContext<AppShellContextValue | null>(null);

export function useAppShell(): AppShellContextValue {
  const ctx = useContext(AppShellContext);
  if (!ctx) {
    throw new Error('useAppShell must be used inside AppShell');
  }
  return ctx;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { href: '/', label: 'Tổng quan', icon: LayoutDashboard },
  { href: '/transactions', label: 'Giao dịch', icon: ArrowLeftRight },
  { href: '/wallets', label: 'Ví', icon: Wallet },
  { href: '/categories', label: 'Danh mục', icon: Tags },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [hasToken, setHasToken] = useState<boolean | null>(null);
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionResponse | null>(null);
  const [defaultWalletId, setDefaultWalletId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (!token) {
      setHasToken(false);
      router.replace('/login');
    } else {
      setHasToken(true);
    }
  }, [router]);

  const {
    data: user,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => apiFetch<UserResponse>('/auth/me'),
    enabled: hasToken === true,
    retry: false,
  });

  useEffect(() => {
    if (isError) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      router.replace('/login');
    }
  }, [isError, router]);

  const handleLogout = async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    try {
      if (refreshToken) {
        await apiFetch('/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
        });
      }
    } catch {
      // Ignore network errors during logout
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      queryClient.clear();
      router.replace('/login');
    }
  };

  const openCreateTransaction = useCallback((walletId?: string) => {
    setEditingTx(null);
    setDefaultWalletId(walletId);
    setIsTxModalOpen(true);
  }, []);

  const openEditTransaction = useCallback((transaction: TransactionResponse) => {
    setEditingTx(transaction);
    setDefaultWalletId(undefined);
    setIsTxModalOpen(true);
  }, []);

  if (hasToken !== true || isLoading || !user) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">Đang tải dữ liệu...</p>
      </div>
    );
  }

  return (
    <AppShellContext.Provider value={{ user, openCreateTransaction, openEditTransaction }}>
      <div className="min-h-screen bg-background text-foreground">
        {/* Desktop Sidebar */}
        <aside
          aria-label="Điều hướng chính"
          className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-surface border-r border-border"
        >
          <div className="flex h-16 items-center gap-3 px-5 border-b border-border">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-foreground">
                Finance Manager
              </p>
              <p className="truncate text-[11px] text-muted-foreground">Quản lý tài chính</p>
            </div>
          </div>

          <div className="p-4">
            <button
              type="button"
              onClick={() => openCreateTransaction()}
              className="cursor-pointer w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-amber-400 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-surface shadow-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Ghi giao dịch
            </button>
          </div>

          <nav className="flex-1 space-y-1 px-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`cursor-pointer flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
                    isActive
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground border border-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-border p-4">
            <ThemeSwitcher variant="pill" className="mb-3" />
            <div className="flex items-center gap-3 rounded-xl bg-card border border-border p-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-sm font-bold text-violet-700 dark:text-violet-300">
                {user.displayName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{user.displayName}</p>
                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-2.5 cursor-pointer w-full inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-transparent px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Đăng xuất
            </button>
          </div>
        </aside>

        {/* Mobile Top Header */}
        <header className="md:hidden sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface/95 backdrop-blur-md px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-sm font-bold text-foreground">Finance Manager</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground max-w-[110px] truncate">
              {user.displayName}
            </span>
            <ThemeSwitcher variant="icon" />
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Đăng xuất"
              className="cursor-pointer inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border text-muted-foreground hover:bg-muted hover:text-foreground transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="md:pl-64">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10">
            {children}
          </div>
        </main>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Điều hướng di động"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-surface/95 backdrop-blur-md"
        >
          <div className="grid grid-cols-5 items-center h-16 px-1">
            {NAV_ITEMS.slice(0, 2).map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`cursor-pointer flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors duration-200 ${
                    isActive ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => openCreateTransaction()}
                aria-label="Ghi giao dịch mới"
                className="cursor-pointer -mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-amber-500/25 hover:bg-amber-400 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <Plus className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>

            {NAV_ITEMS.slice(2, 4).map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`cursor-pointer flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors duration-200 ${
                    isActive ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Shared Transaction Modal */}
        <TransactionModal
          isOpen={isTxModalOpen}
          onClose={() => {
            setIsTxModalOpen(false);
            setEditingTx(null);
            setDefaultWalletId(undefined);
          }}
          initialTransaction={editingTx}
          defaultWalletId={defaultWalletId}
        />
      </div>
    </AppShellContext.Provider>
  );
}
