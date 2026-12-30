'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AuthResponse } from '@finance/shared-types';
import { Loader2, Wallet } from 'lucide-react';
import { apiFetch, getErrorMessage } from '@/lib/api';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, displayName }),
      });
      localStorage.setItem('accessToken', res.tokens.accessToken);
      localStorage.setItem('refreshToken', res.tokens.refreshToken);
      window.location.href = '/';
    } catch (err) {
      setError(getErrorMessage(err, 'Đăng ký thất bại. Vui lòng thử lại.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="absolute top-4 right-4 z-20">
        <ThemeSwitcher variant="icon" />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex bg-primary text-primary-foreground p-3 rounded-2xl shadow-lg shadow-amber-500/20 mb-4">
          <Wallet className="h-8 w-8" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Tạo tài khoản</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Đã có tài khoản?{' '}
          <Link
            href="/login"
            className="cursor-pointer font-semibold text-amber-600 dark:text-amber-400 hover:text-amber-500 hover:underline transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring rounded"
          >
            Đăng nhập ngay
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-card py-8 px-5 border border-border shadow-xl rounded-2xl sm:px-10">
          <form className="space-y-5" onSubmit={handleSubmit}>
            {error && (
              <div
                role="alert"
                className="p-3.5 bg-destructive/10 border border-destructive/40 rounded-xl text-red-700 dark:text-red-300 text-sm"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="displayName" className="block text-sm font-medium text-foreground">
                Tên hiển thị
              </label>
              <input
                id="displayName"
                type="text"
                required
                placeholder="Nguyễn Văn A"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1.5 block w-full px-3.5 py-2.5 border border-border rounded-xl bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/30 text-sm transition-colors duration-200"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-foreground">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="ban@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 block w-full px-3.5 py-2.5 border border-border rounded-xl bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/30 text-sm transition-colors duration-200"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-foreground">
                Mật khẩu
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="new-password"
                placeholder="Tối thiểu 8 ký tự"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 block w-full px-3.5 py-2.5 border border-border rounded-xl bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/30 text-sm transition-colors duration-200"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="cursor-pointer w-full flex justify-center items-center py-2.5 px-4 rounded-xl text-sm font-semibold text-primary-foreground bg-primary hover:bg-amber-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-card focus:ring-ring disabled:opacity-50 transition-colors duration-200"
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : 'Đăng ký'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
