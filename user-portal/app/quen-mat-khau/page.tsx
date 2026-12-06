'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import api from '@/lib/api';

type Step = 'role' | 'email' | 'otp' | 'newPassword' | 'done';

export default function QuenMatKhauPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('role');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const [role, setRole] = useState<'worker' | 'employer'>('employer');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      setIsLoading(true);
      await api.post('/auth/forgot-password-otp', { email, role });
      setStep('otp');
    } catch {
      setError('Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (otp.length !== 6) {
      setError('Mã OTP phải đủ 6 số');
      return;
    }
    try {
      setIsLoading(true);
      const res = await api.post('/auth/verify-otp', { email, otp, role });
      setResetToken(res.data.resetToken);
      setStep('newPassword');
    } catch {
      setError('Mã OTP không đúng hoặc đã hết hạn');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }
    if (newPassword.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }
    try {
      setIsLoading(true);
      await api.post('/auth/reset-password', {
        token: resetToken,
        new_password: newPassword,
      });
      setStep('done');
    } catch {
      setError('Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-md p-8">

        {/* Bước 1: Chọn loại tài khoản */}
        {step === 'role' && (
          <>
            <div className="text-center mb-8">
              <div className="text-5xl mb-4">🔑</div>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">Quên mật khẩu</h1>
              <p className="text-gray-500 text-sm">Bạn đang dùng loại tài khoản nào?</p>
            </div>
            <div className="flex flex-col gap-4">
              <button
                onClick={() => { setRole('worker'); setStep('email'); }}
                className="w-full py-4 rounded-xl border-2 border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left px-5 flex items-center gap-4"
              >
                <span className="text-3xl">👷</span>
                <div>
                  <p className="font-semibold text-gray-800">Người lao động</p>
                  <p className="text-sm text-gray-500">Đăng ký bằng số điện thoại</p>
                </div>
              </button>
              <button
                onClick={() => { setRole('employer'); setStep('email'); }}
                className="w-full py-4 rounded-xl border-2 border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left px-5 flex items-center gap-4"
              >
                <span className="text-3xl">🏢</span>
                <div>
                  <p className="font-semibold text-gray-800">Nhà tuyển dụng</p>
                  <p className="text-sm text-gray-500">Đăng ký bằng email</p>
                </div>
              </button>
            </div>
          </>
        )}

        {/* Bước 2: Nhập email */}
        {step === 'email' && (
          <>
            <div className="text-center mb-8">
              <div className="text-5xl mb-4">{role === 'worker' ? '👷' : '🏢'}</div>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">Nhập email xác nhận</h1>
              <p className="text-gray-500 text-sm">
                {role === 'worker'
                  ? 'Nhập email trong hồ sơ người lao động của bạn'
                  : 'Nhập email đăng ký tài khoản nhà tuyển dụng'}
              </p>
            </div>
            <form onSubmit={handleSendOtp} className="flex flex-col gap-4">
              <Input
                label="Email"
                type="email"
                placeholder="email@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
              {error && <p className="text-red-600 text-sm">⚠️ {error}</p>}
              <Button type="submit" size="lg" isLoading={isLoading}>
                Gửi mã OTP
              </Button>
              <button
                type="button"
                onClick={() => { setStep('role'); setError(''); }}
                className="text-blue-600 text-sm hover:underline text-center"
              >
                ← Chọn lại loại tài khoản
              </button>
            </form>
          </>
        )}

        {/* Bước 3: Nhập OTP */}
        {step === 'otp' && (
          <>
            <div className="text-center mb-8">
              <div className="text-5xl mb-4">📱</div>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">Nhập mã OTP</h1>
              <p className="text-gray-500 text-sm">
                Mã 6 số đã gửi đến <strong>{email}</strong>
              </p>
              <p className="text-gray-400 text-xs mt-1">Kiểm tra hộp thư và thư mục Spam</p>
            </div>
            <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
              <div>
                <label className="text-base font-semibold text-gray-700 block mb-1.5">
                  Mã OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="• • • • • •"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-4 py-4 text-3xl font-bold text-center tracking-[0.5em] border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>
              {error && <p className="text-red-600 text-sm">⚠️ {error}</p>}
              <Button type="submit" size="lg" isLoading={isLoading}>
                Xác nhận mã
              </Button>
              <button
                type="button"
                onClick={() => { setStep('email'); setOtp(''); setError(''); }}
                className="text-blue-600 text-sm hover:underline text-center"
              >
                ← Gửi lại mã OTP
              </button>
            </form>
          </>
        )}

        {/* Bước 4: Đặt mật khẩu mới */}
        {step === 'newPassword' && (
          <>
            <div className="text-center mb-8">
              <div className="text-5xl mb-4">🔒</div>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">Đặt mật khẩu mới</h1>
              <p className="text-gray-500 text-sm">Nhập mật khẩu mới cho tài khoản của bạn</p>
            </div>
            <form onSubmit={handleResetPassword} className="flex flex-col gap-4">
              <Input
                label="Mật khẩu mới"
                type="password"
                placeholder="Ít nhất 6 ký tự"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                required
              />
              <Input
                label="Xác nhận mật khẩu"
                type="password"
                placeholder="Nhập lại mật khẩu mới"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                required
              />
              {error && <p className="text-red-600 text-sm">⚠️ {error}</p>}
              <Button type="submit" size="lg" isLoading={isLoading}>
                Đặt lại mật khẩu
              </Button>
            </form>
          </>
        )}

        {/* Hoàn tất */}
        {step === 'done' && (
          <div className="text-center">
            <div className="text-5xl mb-4">✅</div>
            <h2 className="text-xl font-bold text-gray-800 mb-2">Đặt lại mật khẩu thành công!</h2>
            <p className="text-gray-500 mb-6">Bạn có thể đăng nhập bằng mật khẩu mới.</p>
            <Button size="lg" onClick={() => router.push('/dang-nhap')} className="w-full">
              Đăng nhập ngay
            </Button>
          </div>
        )}

        {step !== 'done' && (
          <p className="text-center text-gray-500 mt-6">
            <Link href="/dang-nhap" className="text-blue-600 font-semibold hover:underline">
              ← Quay lại đăng nhập
            </Link>
          </p>
        )}

      </div>
    </div>
  );
}