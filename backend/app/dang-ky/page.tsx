'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import api from '@/lib/api';

export default function DangKyPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultRole = searchParams.get('role') || 'worker';

  const [role, setRole] = useState<'worker' | 'employer'>(defaultRole as 'worker' | 'employer');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [form, setForm] = useState({
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);

    // Validate phía client
    const clientErrors: string[] = [];
    if (form.password !== form.confirmPassword) {
      clientErrors.push('Mật khẩu xác nhận không khớp');
    }
    if (form.password.length < 6) {
      clientErrors.push('Mật khẩu phải có ít nhất 6 ký tự');
    }
    if (role === 'worker' && !form.phone) {
      clientErrors.push('Vui lòng nhập số điện thoại');
    }
    if (role === 'employer' && !form.email) {
      clientErrors.push('Vui lòng nhập email');
    }
    if (clientErrors.length > 0) {
      setErrors(clientErrors);
      return;
    }

    try {
      setIsLoading(true);
      await api.post('/auth/register', {
        ...(role === 'worker' ? { phone: form.phone } : { email: form.email }),
        password: form.password,
        role,
      });
      router.push('/dang-nhap?registered=true');
    } catch (err: any) {
      const msg = err.response?.data?.message;
      if (Array.isArray(msg)) {
        setErrors(msg);
      } else if (typeof msg === 'string') {
        setErrors([msg]);
      } else {
        setErrors(['Đăng ký thất bại, vui lòng thử lại']);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-md p-8">

        {/* Tiêu đề */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Đăng ký</h1>
          <p className="text-gray-500">Tạo tài khoản miễn phí ngay hôm nay</p>
        </div>

        {/* Chọn vai trò */}
        <div className="flex gap-3 mb-6">
          <button
            type="button"
            onClick={() => setRole('worker')}
            className={`flex-1 py-3 rounded-xl font-semibold border-2 transition-all ${
              role === 'worker'
                ? 'border-blue-600 bg-blue-50 text-blue-600'
                : 'border-gray-200 text-gray-500 hover:border-gray-300'
            }`}
          >
            👷 Tìm việc làm
          </button>
          <button
            type="button"
            onClick={() => setRole('employer')}
            className={`flex-1 py-3 rounded-xl font-semibold border-2 transition-all ${
              role === 'employer'
                ? 'border-blue-600 bg-blue-50 text-blue-600'
                : 'border-gray-200 text-gray-500 hover:border-gray-300'
            }`}
          >
            🏢 Tuyển dụng
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {role === 'worker' ? (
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
              label="Email công ty"
              type="email"
              placeholder="congty@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          )}

          {/* Mật khẩu */}
          <div className="relative">
            <Input
              label="Mật khẩu"
              type={showPassword ? 'text' : 'password'}
              placeholder="Ít nhất 6 ký tự"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-10 text-gray-400 hover:text-gray-600"
            >
              {showPassword ? '🙈' : '👁️'}
            </button>
          </div>

          {/* Xác nhận mật khẩu */}
          <div className="relative">
            <Input
              label="Xác nhận mật khẩu"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Nhập lại mật khẩu"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              required
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-10 text-gray-400 hover:text-gray-600"
            >
              {showConfirmPassword ? '🙈' : '👁️'}
            </button>
          </div>

          {/* Hiển thị lỗi */}
          {errors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              {errors.map((err, i) => (
                <p key={i} className="text-red-600 text-sm">⚠️ {err}</p>
              ))}
            </div>
          )}

          <Button type="submit" size="lg" isLoading={isLoading} className="mt-2">
            Đăng ký ngay
          </Button>
        </form>

        {/* Link đăng nhập */}
        <p className="text-center text-gray-500 mt-6">
          Đã có tài khoản?{' '}
          <Link href="/dang-nhap" className="text-blue-600 font-semibold hover:underline">
            Đăng nhập
          </Link>
        </p>

      </div>
    </div>
  );
}