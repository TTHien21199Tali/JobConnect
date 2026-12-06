'use client';

import { useState, useEffect } from 'react';
import Badge from '@/components/ui/Badge';
import api from '@/lib/api';

interface Employer {
  id: string;
  companyName: string;
  contactPhone?: string;
  address?: string;
  logoUrl?: string;
  status: string;
}

export default function DashboardHoSoPage() {
  const [employer, setEmployer] = useState<Employer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({ companyName: '', contactPhone: '', address: '', logoUrl: '' });

  useEffect(() => { fetchProfile(); }, []);

  const fetchProfile = async () => {
    try {
      const r = await api.get('/employers/me');
      setEmployer(r.data);
      setForm({
        companyName: r.data.companyName || '',
        contactPhone: r.data.contactPhone || '',
        address: r.data.address || '',
        logoUrl: r.data.logoUrl || '',
      });
    } catch {
      setIsEditing(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('http://localhost:3000/upload/file', {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` },
        body: formData,
      });
      const data = await response.json();
      setForm(prev => ({ ...prev, logoUrl: data.url }));
    } catch { setError('Upload logo thất bại'); }
    finally { setIsUploading(false); }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      setIsSaving(true);
      await api.put('/employers/me', {
        companyName: form.companyName,
        contactPhone: form.contactPhone || undefined,
        address: form.address || undefined,
        logoUrl: form.logoUrl || undefined,
      });
      setSuccess('Cập nhật hồ sơ thành công!');
      setIsEditing(false);
      fetchProfile();
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Có lỗi xảy ra');
    } finally { setIsSaving(false); }
  };

  const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-sm";
  const labelClass = "text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1";

  if (isLoading) return (
    <div className="flex justify-center items-center h-96">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent" />
    </div>
  );

  return (
    <div className="p-4 sm:p-8">

      {/* Topbar */}
      <div className="flex items-start justify-between mb-6 gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">Hồ sơ doanh nghiệp</h1>
          <p className="text-gray-500 text-sm mt-1">Thông tin công ty hiển thị trên các tin tuyển dụng</p>
        </div>
        {employer && !isEditing && (
          <button onClick={() => setIsEditing(true)}
            className="flex items-center gap-1.5 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors whitespace-nowrap shrink-0 mt-1">
            ✏️ Chỉnh sửa
          </button>
        )}
      </div>

      {success && <p className="text-green-700 text-sm mb-4">✅ {success}</p>}
      {error && <p className="text-red-600 text-sm mb-4">⚠️ {error}</p>}

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex flex-col sm:flex-row gap-0">

          {/* Logo */}
          <div className="sm:w-48 shrink-0 bg-gray-50 flex flex-col items-center justify-center p-6 sm:border-r border-gray-100 border-b sm:border-b-0">
            <div className="relative">
              {form.logoUrl ? (
                <img src={form.logoUrl} alt="Logo"
                  className="w-24 h-24 rounded-2xl object-cover shadow border-4 border-white" />
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-4xl font-bold shadow">
                  {form.companyName?.[0]?.toUpperCase() || '?'}
                </div>
              )}
              {isEditing && (
                <label className="absolute bottom-1 right-1 bg-white rounded-full p-1.5 shadow cursor-pointer border border-gray-200 hover:bg-gray-50">
                  {isUploading ? (
                    <div className="w-3.5 h-3.5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  )}
                  <input type="file" accept="image/*" onChange={handleUploadLogo} className="hidden" disabled={isUploading} />
                </label>
              )}
            </div>
            {employer && <Badge status={employer.status} className="mt-3" />}
          </div>

          {/* Content */}
          <div className="flex-1 p-5 sm:p-6">
            {isEditing ? (
              <form onSubmit={handleSave} className="flex flex-col gap-4">
                <div>
                  <label className={labelClass}>Tên công ty *</label>
                  <input className={inputClass} value={form.companyName}
                    onChange={e => setForm({ ...form, companyName: e.target.value })} required />
                </div>
                <div>
                  <label className={labelClass}>Số điện thoại</label>
                  <input className={inputClass} type="tel" value={form.contactPhone}
                    onChange={e => setForm({ ...form, contactPhone: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Địa chỉ</label>
                  <input className={inputClass} value={form.address}
                    onChange={e => setForm({ ...form, address: e.target.value })} />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="submit" disabled={isSaving}
                    className="flex-1 sm:flex-none px-6 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors text-sm">
                    {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                  {employer && (
                    <button type="button" onClick={() => { setIsEditing(false); setError(''); setSuccess(''); }}
                      className="px-5 py-2.5 border border-gray-300 text-gray-600 font-medium rounded-lg hover:bg-gray-50 transition-colors text-sm">
                      Hủy
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <div className="flex flex-col gap-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    {employer?.companyName || '—'}
                  </h2>
                </div>
                <div className="flex flex-col gap-2 mt-1">
                  {employer?.contactPhone && (
                    <InfoLine label="Số điện thoại" value={employer.contactPhone} />
                  )}
                  {employer?.address && (
                    <InfoLine label="Địa chỉ" value={employer.address} />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-sm text-gray-400 min-w-[120px] shrink-0">{label}</span>
      <span className="text-sm text-gray-800">{value}</span>
    </div>
  );
}