'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import api from '@/lib/api';
import { Worker } from '@/types';

export default function HoSoPage() {
  const router = useRouter();
  const [worker, setWorker] = useState<Worker | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    skills: [] as string[],
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get('/workers/me');
      setWorker(response.data);
      setForm({
        fullName: response.data.fullName,
        phone: response.data.phone || '',
        skills: response.data.skills || [],
      });
    } catch (err: any) {
      if (err.response?.status === 404) {
        setIsEditing(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddSkill = () => {
    if (skillInput.trim() && !form.skills.includes(skillInput.trim())) {
      setForm({ ...form, skills: [...form.skills, skillInput.trim()] });
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setForm({ ...form, skills: form.skills.filter(s => s !== skill) });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      setIsSaving(true);
      if (worker) {
        await api.put('/workers/me', form);
        setSuccess('Cập nhật hồ sơ thành công!');
      } else {
        await api.post('/workers', form);
        setSuccess('Tạo hồ sơ thành công!');
      }
      setIsEditing(false);
      fetchProfile();
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Có lỗi xảy ra');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Hồ sơ của tôi</h1>
        {worker && !isEditing && (
          <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
            ✏️ Chỉnh sửa
          </Button>
        )}
      </div>

      {/* Trạng thái hồ sơ */}
      {worker && (
        <Card className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm mb-1">Trạng thái hồ sơ</p>
              <Badge status={worker.status} />
            </div>
            {worker.status === 'pending' && (
              <p className="text-sm text-gray-500 text-right">
                Hồ sơ đang chờ<br />admin xét duyệt
              </p>
            )}
          </div>
        </Card>
      )}

      {/* Form hồ sơ */}
      <Card title={worker ? 'Thông tin cá nhân' : 'Tạo hồ sơ mới'}>
        {!worker && (
          <div className="bg-blue-50 rounded-lg p-4 mb-6 text-blue-700 text-sm">
            💡 Hãy tạo hồ sơ để được giới thiệu việc làm phù hợp!
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-green-700 text-sm mb-4">
            ✅ {success}
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-600 text-sm mb-4">
            ⚠️ {error}
          </div>
        )}

        {isEditing ? (
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <Input
              label="Họ và tên"
              placeholder="Nguyễn Văn A"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />

            <Input
              label="Số điện thoại"
              type="tel"
              placeholder="0901234567"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />

            {/* Kỹ năng */}
            <div>
              <label className="text-base font-semibold text-gray-700 block mb-1.5">
                Kỹ năng
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="Ví dụ: Bốc vác, Lái xe..."
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
                <Button type="button" variant="outline" onClick={handleAddSkill}>
                  Thêm
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.skills.map((skill) => (
                  <span key={skill} className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm flex items-center gap-1">
                    {skill}
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="hover:text-red-500 ml-1"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex gap-3 mt-2">
              <Button type="submit" isLoading={isSaving} className="flex-1">
                {worker ? 'Lưu thay đổi' : 'Tạo hồ sơ'}
              </Button>
              {worker && (
                <Button type="button" variant="outline" onClick={() => setIsEditing(false)}>
                  Hủy
                </Button>
              )}
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-sm text-gray-500">Họ và tên</p>
              <p className="text-lg font-semibold text-gray-800">{worker?.fullName}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Số điện thoại</p>
              <p className="text-lg text-gray-800">{worker?.phone || '—'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-2">Kỹ năng</p>
              <div className="flex flex-wrap gap-2">
                {worker?.skills?.length ? (
                  worker.skills.map((skill) => (
                    <span key={skill} className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm">
                      {skill}
                    </span>
                  ))
                ) : (
                  <p className="text-gray-400">Chưa có kỹ năng</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}