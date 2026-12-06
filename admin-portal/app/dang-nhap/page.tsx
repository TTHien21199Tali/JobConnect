'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { User } from '@/types';

export default function DangNhapPage() {
  const router = useRouter();
  const { setAuth, initialize } = useAuthStore();

  const [step, setStep] = useState<'login' | 'otp'>('login');
  const [userId, setUserId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ email: '', password: '' });
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Nếu đã đăng nhập thì redirect luôn
  useEffect(() => {
    initialize().then(() => {
      if (useAuthStore.getState().isAuthenticated) {
        router.replace('/dashboard');
      }
    });
  }, []);

  // Bước 1: Đăng nhập email + password
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      setIsLoading(true);
      const res = await api.post('/auth/login', {
        email: form.email,
        password: form.password,
      });

      // Admin có 2FA → chuyển sang bước OTP
      if (res.data.requires_2fa) {
        setUserId(res.data.userId);
        setStep('otp');
        setTimeout(() => otpRefs.current[0]?.focus(), 100);
        return;
      }

      // Admin không bật 2FA (trường hợp hiếm)
      const access_token = res.data.access_token || res.data.accessToken;
      const refresh_token = res.data.refresh_token || res.data.refreshToken;

      const meRes = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${access_token}` },
      });

      const role = meRes.data.role || meRes.data.user_role;
      if (role !== 'admin') {
        setError('Tài khoản không có quyền truy cập admin');
        return;
      }

      const userData: User = {
        id: meRes.data.id,
        email: meRes.data.email,
        role: 'admin',
        isActive: meRes.data.isActive ?? true,
        emailVerified: meRes.data.emailVerified ?? false,
      };

      setAuth(userData, access_token, refresh_token);
      router.push('/dashboard');
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Email hoặc mật khẩu không đúng');
    } finally {
      setIsLoading(false);
    }
  };

  // Bước 2: Xác thực OTP
  const handleVerifyOtp = async (code: string) => {
    if (code.length !== 6) return;
    setError('');
    try {
      setIsLoading(true);
      const res = await api.post('/auth/2fa/login', { userId, token: code });

      const access_token = res.data.access_token || res.data.accessToken;
      const refresh_token = res.data.refresh_token || res.data.refreshToken;

      const meRes = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${access_token}` },
      });

      const userData: User = {
        id: meRes.data.id,
        email: meRes.data.email,
        role: 'admin',
        isActive: meRes.data.isActive ?? true,
        emailVerified: meRes.data.emailVerified ?? false,
      };

      // setAuth sẽ lưu vào cả localStorage lẫn cookie
      setAuth(userData, access_token, refresh_token);

      // Dùng router.push — cookie đã được set nên middleware sẽ cho qua
      router.push('/dashboard');
    } catch {
      setError('Mã OTP không đúng hoặc đã hết hạn');
      setOtpDigits(['', '', '', '', '', '']);
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpDigitChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const digits = [...otpDigits];
    digits[index] = value.slice(-1);
    setOtpDigits(digits);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
    const full = digits.join('');
    if (full.length === 6) handleVerifyOtp(full);
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
      <div className="absolute inset-0 opacity-[0.03]" style={{
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
        backgroundSize: '40px 40px',
      }} />

      <div className="relative w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center mb-4">
            <Image
              src="/img/logo.png"
              alt="Logo công ty"
              width={400}
              height={400}
              priority
              className="rounded-2xl object-contain"
            />
          </div>
          
          <p className="text-slate-500 text-sm mt-1">Admin Portal</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8">
          {step === 'login' ? (
            <>
              <div className="mb-6">
                <h2 className="text-white font-bold text-xl">Đăng nhập</h2>
                <p className="text-slate-400 text-sm mt-1">Dành riêng cho quản trị viên</p>
              </div>

              <form onSubmit={handleLogin} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-300">Email</label>
                  <input
                    type="email"
                    placeholder="admin@jobconnect.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                    className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white
                      placeholder-slate-500 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-300">Mật khẩu</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                    className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white
                      placeholder-slate-500 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>

                {error && (
                  <div className="bg-red-950 border border-red-800 rounded-xl px-4 py-3 text-red-400 text-sm">
                    ⚠️ {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-sm
                    transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-1"
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      Đang đăng nhập...
                    </span>
                  ) : 'Đăng nhập'}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="mb-6 text-center">
                <div className="text-4xl mb-3">🔐</div>
                <h2 className="text-white font-bold text-xl">Xác thực 2 bước</h2>
                <p className="text-slate-400 text-sm mt-1">Nhập mã 6 số từ Google Authenticator</p>
              </div>

              <div className="flex gap-2 justify-center mb-5">
                {otpDigits.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => { otpRefs.current[i] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpDigitChange(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                    disabled={isLoading}
                    className="w-11 h-12 text-center text-white text-lg font-bold rounded-xl
                      bg-slate-800 border-2 border-slate-700
                      focus:outline-none focus:border-blue-500 transition-colors disabled:opacity-50"
                  />
                ))}
              </div>

              {error && (
                <div className="bg-red-950 border border-red-800 rounded-xl px-4 py-3 text-red-400 text-sm mb-4">
                  ⚠️ {error}
                </div>
              )}

              <button
                onClick={() => handleVerifyOtp(otpDigits.join(''))}
                disabled={isLoading || otpDigits.join('').length !== 6}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-sm
                  transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Đang xác thực...' : 'Xác nhận'}
              </button>

              <button
                onClick={() => { setStep('login'); setError(''); setOtpDigits(['','','','','','']); }}
                className="w-full mt-3 text-slate-400 hover:text-slate-200 text-sm transition-colors"
              >
                ← Quay lại
              </button>
            </>
          )}
        </div>

        <p className="text-center text-slate-600 text-xs mt-6">© 2026 Kết Nối Việc Làm</p>
      </div>
    </div>
  );
}