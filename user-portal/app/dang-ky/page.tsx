'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import PasswordInput from '@/components/ui/PasswordInput';
import api from '@/lib/api';

export default function DangKyPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultRole = searchParams.get('role') || 'worker';

  const [role, setRole] = useState<'worker' | 'employer'>(defaultRole as 'worker' | 'employer');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [form, setForm] = useState({
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);

    const clientErrors: string[] = [];
    if (role === 'worker' && !form.phone) clientErrors.push('Vui lòng nhập số điện thoại');
    if (role === 'employer' && !form.email) clientErrors.push('Vui lòng nhập email');
    if (form.password.length < 6) clientErrors.push('Mật khẩu phải có ít nhất 6 ký tự');
    if (form.password !== form.confirmPassword) clientErrors.push('Mật khẩu xác nhận không khớp');

    if (clientErrors.length > 0) { setErrors(clientErrors); return; }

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
      setErrors(Array.isArray(msg) ? msg : [msg || 'Đăng ký thất bại']);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-md p-8">

        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Đăng ký</h1>
          <p className="text-gray-500">Tạo tài khoản miễn phí ngay hôm nay</p>
        </div>

        <div className="flex gap-3 mb-6">
          {(['worker', 'employer'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`flex-1 py-3 rounded-xl font-semibold border-2 transition-all ${
                role === r
                  ? 'border-blue-600 bg-blue-50 text-blue-600'
                  : 'border-gray-200 text-gray-500 hover:border-gray-300'
              }`}
            >
              {r === 'worker' ? '👷 Tìm việc làm' : '🏢 Tuyển dụng'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {role === 'worker' ? (
            <Input
              label="Số điện thoại"
              type="tel"
              placeholder="0901234567"
              hint="Định dạng: 0901234567 hoặc +84901234567"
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

          <PasswordInput
            label="Mật khẩu"
            placeholder="Ít nhất 6 ký tự"
            value={form.password}
            onChange={(val) => setForm({ ...form, password: val })}
            showStrength={true}
            required
          />

          <PasswordInput
            label="Xác nhận mật khẩu"
            placeholder="Nhập lại mật khẩu"
            value={form.confirmPassword}
            onChange={(val) => setForm({ ...form, confirmPassword: val })}
            required
            error={
              form.confirmPassword && form.password !== form.confirmPassword
                ? 'Mật khẩu không khớp'
                : undefined
            }
          />

          {errors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex flex-col gap-1">
              {errors.map((err, i) => (
                <p key={i} className="text-red-600 text-sm">⚠️ {err}</p>
              ))}
            </div>
          )}

          <Button type="submit" size="lg" isLoading={isLoading} className="mt-2">
            Đăng ký ngay
          </Button>
        </form>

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