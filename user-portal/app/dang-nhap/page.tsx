'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';

export default function DangNhapPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get('registered');
  const { setAuth } = useAuthStore();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [requires2FA, setRequires2FA] = useState(false);
  const [userId, setUserId] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [form, setForm] = useState({
    phone: '',
    email: '',
    password: '',
    loginType: 'phone' as 'phone' | 'email',
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      setIsLoading(true);
      const response = await api.post('/auth/login', {
        ...(form.loginType === 'phone'
          ? { phone: form.phone }
          : { email: form.email }),
        password: form.password,
      });

      if (response.data.requires_2fa) {
        setRequires2FA(true);
        setUserId(response.data.userId);
        return;
      }

      const { access_token, refresh_token } = response.data;
      const meResponse = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${access_token}` }
      });
      const user = meResponse.data;
      setAuth(user, access_token, refresh_token);

      if (user.role === 'worker') {
        router.push('/ho-so');
      } else if (user.role === 'employer') {
        try {
          await api.get('/employers/me', {
            headers: { Authorization: `Bearer ${access_token}` }
          });
          router.push('/dashboard'); // thay vì /tuyen-dung
        } catch {
          router.push('/ho-so-doanh-nghiep');
        }
      } else if (user.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/');
      }
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Đăng nhập thất bại');
    } finally {
      setIsLoading(false);
    }
  };

  const handle2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      setIsLoading(true);
      const response = await api.post('/auth/2fa/login', {
        userId,
        token: otpCode,
      });

      const { access_token, refresh_token } = response.data;
      setAuth({ id: userId, role: 'admin', isActive: true, emailVerified: true }, access_token, refresh_token);
      router.push('/admin');
    } catch (err: any) {
      setError('Mã OTP không đúng hoặc đã hết hạn');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-md p-8">

        {!requires2FA ? (
          <>
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-gray-800 mb-2">Đăng nhập</h1>
              <p className="text-gray-500">Chào mừng bạn quay lại!</p>
            </div>

            {registered && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-green-700 text-sm mb-4">
                ✅ Đăng ký thành công! Vui lòng đăng nhập.
              </div>
            )}

            <div className="flex gap-3 mb-6">
              <button
                onClick={() => setForm({ ...form, loginType: 'phone' })}
                className={`flex-1 py-3 rounded-xl font-semibold border-2 transition-all ${
                  form.loginType === 'phone'
                    ? 'border-blue-600 bg-blue-50 text-blue-600'
                    : 'border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
              >
                📱 Số điện thoại
              </button>
              <button
                onClick={() => setForm({ ...form, loginType: 'email' })}
                className={`flex-1 py-3 rounded-xl font-semibold border-2 transition-all ${
                  form.loginType === 'email'
                    ? 'border-blue-600 bg-blue-50 text-blue-600'
                    : 'border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
              >
                📧 Email
              </button>
            </div>

            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              {form.loginType === 'phone' ? (
                <Input
                  label="Số điện thoại"
                  type="tel"
                  placeholder="0901234567"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  required
                />
              ) : (
                <Input
                  label="Email"
                  type="email"
                  placeholder="email@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              )}

              <Input
                label="Mật khẩu"
                type="password"
                placeholder="Nhập mật khẩu"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />

              <div className="text-right">
                <Link href="/quen-mat-khau" className="text-blue-600 text-sm hover:underline">
                  Quên mật khẩu?
                </Link>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-600 text-sm">
                  ⚠️ {error}
                </div>
              )}

              <Button type="submit" size="lg" isLoading={isLoading} className="mt-2">
                Đăng nhập
              </Button>
            </form>

            <p className="text-center text-gray-500 mt-6">
              Chưa có tài khoản?{' '}
              <Link href="/dang-ky" className="text-blue-600 font-semibold hover:underline">
                Đăng ký ngay
              </Link>
            </p>
          </>
        ) : (
          <>
            <div className="text-center mb-8">
              <div className="text-5xl mb-4">🔐</div>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">Xác thực 2 bước</h1>
              <p className="text-gray-500">Nhập mã OTP từ Google Authenticator</p>
            </div>

            <form onSubmit={handle2FA} className="flex flex-col gap-4">
              <Input
                label="Mã OTP"
                type="text"
                placeholder="Nhập 6 số"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                maxLength={6}
                required
              />

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-600 text-sm">
                  ⚠️ {error}
                </div>
              )}

              <Button type="submit" size="lg" isLoading={isLoading}>
                Xác nhận
              </Button>
            </form>
          </>
        )}

      </div>
    </div>
  );
}