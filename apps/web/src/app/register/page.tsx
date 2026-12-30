'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AuthResponse } from '@finance/shared-types';
import { Loader2, Wallet } from 'lucide-react';
import { apiFetch, getErrorMessage } from '@/lib/api';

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
    <div className="min-h-screen bg-[#0F172A] text-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex bg-[#F59E0B] text-[#0F172A] p-3 rounded-2xl shadow-lg shadow-amber-500/20 mb-4">
          <Wallet className="h-8 w-8" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-bold text-[#F8FAFC] tracking-tight">Tạo tài khoản</h1>
        <p className="mt-2 text-sm text-[#94A3B8]">
          Đã có tài khoản?{' '}
          <Link
            href="/login"
            className="cursor-pointer font-semibold text-[#F59E0B] hover:text-[#FBBF24] hover:underline transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] rounded"
          >
            Đăng nhập ngay
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[#222735] py-8 px-5 border border-[#334155] shadow-xl rounded-2xl sm:px-10">
          <form className="space-y-5" onSubmit={handleSubmit}>
            {error && (
              <div
                role="alert"
                className="p-3.5 bg-[#EF4444]/10 border border-[#EF4444]/40 rounded-xl text-[#FCA5A5] text-sm"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="displayName" className="block text-sm font-medium text-[#F8FAFC]">
                Tên hiển thị
              </label>
              <input
                id="displayName"
                type="text"
                required
                placeholder="Nguyễn Văn A"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1.5 block w-full px-3.5 py-2.5 border border-[#334155] rounded-xl bg-[#0F172A] text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#F59E0B] focus:ring-2 focus:ring-[#F59E0B]/30 text-sm transition-colors duration-200"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-[#F8FAFC]">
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
                className="mt-1.5 block w-full px-3.5 py-2.5 border border-[#334155] rounded-xl bg-[#0F172A] text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#F59E0B] focus:ring-2 focus:ring-[#F59E0B]/30 text-sm transition-colors duration-200"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-[#F8FAFC]">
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
                className="mt-1.5 block w-full px-3.5 py-2.5 border border-[#334155] rounded-xl bg-[#0F172A] text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#F59E0B] focus:ring-2 focus:ring-[#F59E0B]/30 text-sm transition-colors duration-200"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="cursor-pointer w-full flex justify-center items-center py-2.5 px-4 rounded-xl text-sm font-semibold text-[#0F172A] bg-[#F59E0B] hover:bg-[#FBBF24] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#222735] focus:ring-[#F59E0B] disabled:opacity-50 transition-colors duration-200"
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : 'Đăng ký'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
