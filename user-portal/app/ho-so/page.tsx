'use client';

import { useState, useEffect } from 'react';
import Badge from '@/components/ui/Badge';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/utils';

export default function HoSoPage() {
  const [worker, setWorker] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [positionInput, setPositionInput] = useState('');
  const [provinces, setProvinces] = useState<any[]>([]);
  const [districts, setDistricts] = useState<any[]>([]);
  const [workZones, setWorkZones] = useState<any[]>([]);
  const [radiusOptions, setRadiusOptions] = useState<any[]>([]);
  const [experienceLevels, setExperienceLevels] = useState<any[]>([]);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    dateOfBirth: '',
    gender: '',
    address: '',
    desiredPositions: [] as string[],
    experienceLevelId: '',
    experienceDescription: '',
    desiredProvinceId: '',
    desiredDistrictId: '',
    desiredWorkZoneId: '',
    desiredRadius: '',
    desiredSalaryMin: '',
    desiredSalaryMax: '',
    cvUrl: '',
    avatarUrl: '',
  });

  useEffect(() => {
    fetchProfile();
    fetchReferenceData();
  }, []);

  // Lắng nghe action từ mobile menu trong Header
  useEffect(() => {
    const onEdit = () => setIsEditing(true);
    const onDelete = () => handleDelete();
    window.addEventListener('ho-so:edit', onEdit);
    window.addEventListener('ho-so:delete', onDelete);
    return () => {
      window.removeEventListener('ho-so:edit', onEdit);
      window.removeEventListener('ho-so:delete', onDelete);
    };
  }, [worker]);

  const fetchReferenceData = async () => {
    try {
      const [expRes, provRes, radRes] = await Promise.all([
        api.get('/reference/experience-levels'),
        api.get('/reference/provinces'),
        api.get('/reference/radius-options'),
      ]);
      setExperienceLevels(expRes.data);
      setProvinces(provRes.data);
      setRadiusOptions(radRes.data);
    } catch {}
  };

  const fetchDistricts = async (provinceId: string) => {
    if (!provinceId) { setDistricts([]); setWorkZones([]); return; }
    try {
      const res = await api.get(`/reference/districts/${provinceId}`);
      setDistricts(res.data);
      setWorkZones([]);
    } catch {}
  };

  const fetchWorkZones = async (districtId: string) => {
    if (!districtId) { setWorkZones([]); return; }
    try {
      const res = await api.get(`/reference/work-zones/${districtId}`);
      setWorkZones(res.data);
    } catch {}
  };

  const fetchProfile = async () => {
    try {
      const r = await api.get('/workers/me');
      setWorker(r.data);
      const data = r.data;
      setForm({
        fullName: data.fullName || '',
        phone: data.phone || '',
        email: data.email || '',
        dateOfBirth: data.dateOfBirth || '',
        gender: data.gender || '',
        address: data.address || '',
        desiredPositions: data.desired_positions || [],
        experienceLevelId: data.experienceLevelId?.toString() || '',
        experienceDescription: data.experienceDescription || '',
        desiredProvinceId: data.desiredProvinceId?.toString() || '',
        desiredDistrictId: data.desiredDistrictId?.toString() || '',
        desiredWorkZoneId: data.desiredWorkZoneId?.toString() || '',
        desiredRadius: data.desiredRadius?.toString() || '',
        desiredSalaryMin: data.desiredSalaryMin?.toString() || '',
        desiredSalaryMax: data.desiredSalaryMax?.toString() || '',
        cvUrl: data.cvUrl || '',
        avatarUrl: data.avatarUrl || '',
      });
      if (data.desiredProvinceId) fetchDistricts(data.desiredProvinceId.toString());
      if (data.desiredDistrictId) fetchWorkZones(data.desiredDistrictId.toString());
    } catch (err: any) {
      if (err.response?.status === 404) setIsEditing(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddPosition = () => {
    if (positionInput.trim() && !form.desiredPositions.includes(positionInput.trim())) {
      setForm({ ...form, desiredPositions: [...form.desiredPositions, positionInput.trim()] });
      setPositionInput('');
    }
  };

  const handleRemovePosition = (pos: string) => {
    setForm({ ...form, desiredPositions: form.desiredPositions.filter(p => p !== pos) });
  };

  const handleUploadCV = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
      setForm(prev => ({ ...prev, cvUrl: data.url }));
      setSuccess('Upload CV thành công!');
    } catch {
      setError('Upload thất bại, vui lòng thử lại');
    } finally {
      setIsUploading(false);
    }
  };

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
      setForm(prev => ({ ...prev, avatarUrl: data.url }));
    } catch {
      setError('Upload ảnh thất bại');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Bạn có chắc muốn xóa hồ sơ này không?')) return;
    setError(''); setSuccess('');
    try {
      await api.delete(`/workers/me/${worker.id}`);
      setWorker(null);
      setIsEditing(true);
      setSuccess('Đã xóa hồ sơ thành công!');
      setForm({
        fullName: '', phone: '', email: '', dateOfBirth: '', gender: '', address: '',
        desiredPositions: [], experienceLevelId: '', experienceDescription: '',
        desiredProvinceId: '', desiredDistrictId: '', desiredWorkZoneId: '',
        desiredRadius: '', desiredSalaryMin: '', desiredSalaryMax: '',
        cvUrl: '', avatarUrl: '',
      });
    } catch {
      setError('Xóa hồ sơ thất bại, vui lòng thử lại');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      setIsSaving(true);
      const payload = {
        fullName: form.fullName,
        phone: form.phone || undefined,
        email: form.email || undefined,
        dateOfBirth: form.dateOfBirth || undefined,
        gender: form.gender || undefined,
        address: form.address || undefined,
        desiredPositions: form.desiredPositions,
        experienceLevelId: form.experienceLevelId ? Number(form.experienceLevelId) : undefined,
        experienceDescription: form.experienceDescription || undefined,
        desiredProvinceId: form.desiredProvinceId ? Number(form.desiredProvinceId) : undefined,
        desiredDistrictId: form.desiredDistrictId ? Number(form.desiredDistrictId) : undefined,
        desiredWorkZoneId: form.desiredWorkZoneId ? Number(form.desiredWorkZoneId) : undefined,
        desiredRadius: form.desiredRadius ? Number(form.desiredRadius) : undefined,
        desiredSalaryMin: form.desiredSalaryMin ? Number(form.desiredSalaryMin) : undefined,
        desiredSalaryMax: form.desiredSalaryMax ? Number(form.desiredSalaryMax) : undefined,
        cvUrl: form.cvUrl || undefined,
        avatarUrl: form.avatarUrl || undefined,
      };
      if (worker) {
        await api.put('/workers/me', payload);
        setSuccess('Cập nhật hồ sơ thành công!');
      } else {
        await api.post('/workers', payload);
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

  const selectClass = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-sm";
  const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-sm";
  const labelClass = "text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1";

  if (isLoading) return (
    <div className="flex justify-center items-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-4 pb-8">

      {/* ── STICKY TOPBAR ── */}
      <div className="sticky top-16 z-40 bg-gray-50 pt-4 pb-3 flex items-center gap-3">
        <div className="flex-1">
          {success && <p className="text-green-700 text-sm">✅ {success}</p>}
          {error && <p className="text-red-600 text-sm">⚠️ {error}</p>}
        </div>
        {worker && !isEditing && !isMobile && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleDelete}
              className="flex items-center gap-1.5 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
            >
              🗑️ Xóa hồ sơ
            </button>
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-1.5 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
            >
              ✏️ Chỉnh sửa
            </button>
          </div>
        )}
      </div>

      {/* ── CV HEADER ── */}
      {/*
        DESKTOP: flex ngang — cột trái w-44 (avatar) + cột phải (thông tin)
        MOBILE:  flex dọc — avatar canh giữa trên, thông tin text-center dưới
      */}
      <div className="bg-white rounded-t-2xl shadow-sm border border-gray-200 border-b-0 overflow-hidden">
        <div className="flex flex-col sm:flex-row gap-0">

          {/* Avatar column */}
          <div className="sm:w-44 shrink-0 bg-gray-50 flex flex-col items-center justify-center p-5 sm:p-6 sm:border-r border-gray-100 border-b sm:border-b-0">
            <div className="relative">
              {form.avatarUrl ? (
                <img
                  src={form.avatarUrl}
                  alt="Avatar"
                  className="w-24 h-24 sm:w-32 sm:h-32 rounded-full object-cover border-4 border-white shadow"
                />
              ) : (
                <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-4xl font-bold shadow border-4 border-white">
                  {form.fullName?.[0]?.toUpperCase() || '?'}
                </div>
              )}
              {isEditing && (
                <label className="absolute bottom-1 right-1 bg-white rounded-full p-1.5 shadow cursor-pointer border border-gray-200 hover:bg-gray-50">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <input type="file" accept="image/*" onChange={handleUploadAvatar} className="hidden" />
                </label>
              )}
            </div>
            {worker && <Badge status={worker.status} className="mt-3" />}
          </div>

          {/* Info column */}
          <div className="flex-1 p-5 sm:p-6 flex flex-col justify-center">
            {isEditing ? (
              <div className="flex flex-col gap-3">
                <div>
                  <label className={labelClass}>Họ và tên *</label>
                  <input
                    className={inputClass}
                    placeholder="Nguyễn Văn A"
                    value={form.fullName}
                    onChange={e => setForm({ ...form, fullName: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Ngày sinh</label>
                    <input
                      className={inputClass}
                      type="date"
                      value={form.dateOfBirth}
                      onChange={e => setForm({ ...form, dateOfBirth: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Giới tính</label>
                    <select className={selectClass} value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}>
                      <option value="">-- Chọn --</option>
                      <option value="Nam">Nam</option>
                      <option value="Nữ">Nữ</option>
                      <option value="Khác">Khác</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Số điện thoại</label>
                    <input
                      className={inputClass}
                      type="tel"
                      placeholder="0901234567"
                      value={form.phone}
                      onChange={e => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Email</label>
                    <input
                      className={inputClass}
                      type="email"
                      placeholder="email@example.com"
                      value={form.email}
                      onChange={e => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Địa chỉ hiện tại</label>
                  <input
                    className={inputClass}
                    placeholder="123 Nguyễn Văn A, Quận 6, TP.HCM"
                    value={form.address}
                    onChange={e => setForm({ ...form, address: e.target.value })}
                  />
                </div>
              </div>
            ) : (
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight uppercase">
                  {worker?.fullName || '—'}
                </h1>
                {worker?.desired_positions?.length > 0 && (
                  <p className="text-blue-600 font-semibold mt-1 text-sm">
                    {worker.desired_positions.join(' • ')}
                  </p>
                )}
                <div className="mt-3 flex flex-col gap-1.5">
                  {worker?.dateOfBirth && <InfoLine label="Ngày sinh" value={new Date(worker.dateOfBirth).toLocaleDateString('vi-VN')} />}
                  {worker?.gender && <InfoLine label="Giới tính" value={worker.gender} />}
                  {worker?.email && <InfoLine label="Email" value={worker.email} />}
                  {worker?.phone && <InfoLine label="Số điện thoại" value={worker.phone} />}
                  {worker?.address && <InfoLine label="Địa chỉ" value={worker.address} />}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── CV BODY ── */}
      <div className="bg-white rounded-b-2xl shadow-sm border border-gray-200 border-t-0 overflow-hidden">
        {isEditing ? (
          <form onSubmit={handleSave}>
            <div className="p-5 sm:p-6 flex flex-col gap-6">

              <FormSection title="VỊ TRÍ ỨNG TUYỂN">
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Ví dụ: Công nhân, Lái xe, Hàn xì..."
                    value={positionInput}
                    onChange={e => setPositionInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddPosition())}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={handleAddPosition}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 whitespace-nowrap"
                  >
                    Thêm
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {form.desiredPositions.map(pos => (
                    <span key={pos} className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm flex items-center gap-1">
                      {pos}
                      <button type="button" onClick={() => handleRemovePosition(pos)} className="hover:text-red-500 text-lg leading-none ml-1">×</button>
                    </span>
                  ))}
                </div>
              </FormSection>

              <FormSection title="KINH NGHIỆM LÀM VIỆC">
                <div className="flex flex-col gap-3">
                  <div>
                    <label className={labelClass}>Số năm kinh nghiệm</label>
                    <select
                      value={form.experienceLevelId}
                      onChange={e => setForm({ ...form, experienceLevelId: e.target.value })}
                      className={selectClass}
                    >
                      <option value="">-- Chọn kinh nghiệm --</option>
                      {experienceLevels.map(exp => (
                        <option key={exp.id} value={exp.id}>{exp.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Mô tả kinh nghiệm</label>
                    <textarea
                      placeholder="Mô tả kinh nghiệm làm việc của bạn..."
                      value={form.experienceDescription}
                      onChange={e => setForm({ ...form, experienceDescription: e.target.value })}
                      rows={3}
                      className={`${inputClass} resize-none`}
                    />
                  </div>
                </div>
              </FormSection>

              <FormSection title="KHU VỰC LÀM VIỆC MONG MUỐN">
                <div className="flex flex-col gap-3">
                  <div>
                    <label className={labelClass}>Tỉnh/Thành phố</label>
                    <select
                      value={form.desiredProvinceId}
                      onChange={e => {
                        setForm({ ...form, desiredProvinceId: e.target.value, desiredDistrictId: '', desiredWorkZoneId: '' });
                        fetchDistricts(e.target.value);
                      }}
                      className={selectClass}
                    >
                      <option value="">-- Chọn --</option>
                      {provinces.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  {districts.length > 0 && (
                    <div>
                      <label className={labelClass}>Quận/Huyện</label>
                      <select
                        value={form.desiredDistrictId}
                        onChange={e => {
                          setForm({ ...form, desiredDistrictId: e.target.value, desiredWorkZoneId: '' });
                          fetchWorkZones(e.target.value);
                        }}
                        className={selectClass}
                      >
                        <option value="">-- Chọn --</option>
                        {districts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    </div>
                  )}
                  {workZones.length > 0 && (
                    <div>
                      <label className={labelClass}>Khu công nghiệp</label>
                      <select
                        value={form.desiredWorkZoneId}
                        onChange={e => setForm({ ...form, desiredWorkZoneId: e.target.value })}
                        className={selectClass}
                      >
                        <option value="">-- Chọn --</option>
                        {workZones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className={labelClass}>Bán kính tìm việc</label>
                    <select
                      value={form.desiredRadius}
                      onChange={e => setForm({ ...form, desiredRadius: e.target.value })}
                      className={selectClass}
                    >
                      <option value="">-- Chọn --</option>
                      {radiusOptions.map(r => <option key={r.id} value={r.value}>{r.label}</option>)}
                    </select>
                  </div>
                </div>
              </FormSection>

              <FormSection title="MỨC LƯƠNG MONG MUỐN">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Lương tối thiểu (VNĐ)</label>
                    <input
                      type="number"
                      placeholder="5000000"
                      value={form.desiredSalaryMin}
                      onChange={e => setForm({ ...form, desiredSalaryMin: e.target.value })}
                      className={inputClass}
                    />
                    {form.desiredSalaryMin && (
                      <p className="text-xs text-blue-600 mt-1">{formatCurrency(Number(form.desiredSalaryMin))}</p>
                    )}
                  </div>
                  <div>
                    <label className={labelClass}>Lương tối đa (VNĐ)</label>
                    <input
                      type="number"
                      placeholder="10000000"
                      value={form.desiredSalaryMax}
                      onChange={e => setForm({ ...form, desiredSalaryMax: e.target.value })}
                      className={inputClass}
                    />
                    {form.desiredSalaryMax && (
                      <p className="text-xs text-blue-600 mt-1">{formatCurrency(Number(form.desiredSalaryMax))}</p>
                    )}
                  </div>
                </div>
              </FormSection>

              <FormSection title="HỒ SƠ CV (KHÔNG BẮT BUỘC)">
                <p className="text-xs text-gray-400 mb-2">Hỗ trợ file PDF, Word. Tối đa 5MB.</p>
                <label className="flex items-center justify-center gap-3 w-full py-4 px-4 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-all">
                  {isUploading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-600 border-t-transparent"></div>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                  )}
                  <span className="text-sm text-gray-500 font-medium">
                    {form.cvUrl ? '✅ Đã tải CV — Click để thay đổi' : 'Click để tải CV lên'}
                  </span>
                  <input type="file" accept=".pdf,.doc,.docx" onChange={handleUploadCV} className="hidden" disabled={isUploading} />
                </label>
                {form.cvUrl && (
                  <a href={form.cvUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm hover:underline mt-2 block">
                    📎 Xem CV đã tải lên
                  </a>
                )}
              </FormSection>
            </div>

            <div className="px-5 sm:px-6 pb-6 flex gap-3">
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors text-sm"
              >
                {isSaving ? 'Đang lưu...' : (worker ? 'Lưu thay đổi' : 'Tạo hồ sơ')}
              </button>
              {worker && (
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-5 py-2.5 border border-gray-300 text-gray-600 font-medium rounded-lg hover:bg-gray-50 transition-colors text-sm"
                >
                  Hủy
                </button>
              )}
            </div>
          </form>
        ) : (
          <div className="p-5 sm:p-6 flex flex-col gap-6">

            {(worker?.experienceLevel || worker?.experienceDescription) && (
              <ViewSection title="KINH NGHIỆM LÀM VIỆC">
                {worker.experienceLevel && <InfoRow label="Số năm kinh nghiệm" value={worker.experienceLevel.label} />}
                {worker.experienceDescription && <InfoRow label="Mô tả" value={worker.experienceDescription} />}
              </ViewSection>
            )}

            {worker?.desiredProvince && (
              <ViewSection title="KHU VỰC LÀM VIỆC MONG MUỐN">
                {worker.desiredProvince && <InfoRow label="Tỉnh/Thành phố" value={worker.desiredProvince.name} />}
                {worker.desiredDistrict && <InfoRow label="Quận/Huyện" value={worker.desiredDistrict.name} />}
                {worker.desiredWorkZone && <InfoRow label="Khu công nghiệp" value={worker.desiredWorkZone.name} />}
                {worker.desiredRadius && <InfoRow label="Bán kính" value={`${worker.desiredRadius} km`} />}
              </ViewSection>
            )}

            {(worker?.desiredSalaryMin || worker?.desiredSalaryMax) && (
              <ViewSection title="MỨC LƯƠNG MONG MUỐN">
                {worker.desiredSalaryMin && <InfoRow label="Tối thiểu" value={formatCurrency(worker.desiredSalaryMin)} highlight />}
                {worker.desiredSalaryMax && <InfoRow label="Tối đa" value={formatCurrency(worker.desiredSalaryMax)} highlight />}
              </ViewSection>
            )}

            {worker?.cvUrl && (
              <ViewSection title="HỒ SƠ CV">
                <a href={worker.cvUrl} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-blue-600 hover:underline text-sm font-medium">
                  📎 Xem CV của tôi
                </a>
              </ViewSection>
            )}

          </div>
        )}
      </div>
    </div>
  );
}

/* ── Helper components ── */

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-sm text-gray-700">
      <span className="text-gray-400">{label}: </span>
      {value}
    </p>
  );
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-3 pb-1.5 border-b border-gray-200">
        {title}
      </h3>
      {children}
    </div>
  );
}

function ViewSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-3 pb-1.5 border-b border-gray-200">
        {title}
      </h3>
      <div className="flex flex-col gap-2 mt-2">
        {children}
      </div>
    </div>
  );
}

function InfoRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-start gap-2 max-sm:flex-col max-sm:gap-0.5">
      <span className="text-sm text-gray-400 min-w-[140px] shrink-0 max-sm:text-xs max-sm:font-medium">{label}</span>
      <span className={`text-sm whitespace-pre-wrap ${highlight ? 'font-semibold text-blue-600' : 'text-gray-900'}`}>
        {value}
      </span>
    </div>
  );
}

function ChangePasswordSection() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');

    if (form.newPassword.length < 6) {
      setError('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }
    if (form.currentPassword === form.newPassword) {
      setError('Mật khẩu mới phải khác mật khẩu hiện tại');
      return;
    }

    try {
      setIsLoading(true);
      await api.post('/auth/change-password', {
        current_password: form.currentPassword,
        new_password: form.newPassword,
      });
      setSuccess('Đổi mật khẩu thành công!');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setIsOpen(false);
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(msg || 'Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      {success && <p className="text-green-700 text-sm mb-3">✅ {success}</p>}
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:underline"
        >
          🔒 Đổi mật khẩu
        </button>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 max-w-sm">
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Mật khẩu hiện tại</label>
            <input type="password" placeholder="Nhập mật khẩu hiện tại"
              value={form.currentPassword}
              onChange={e => setForm({ ...form, currentPassword: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
              required />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Mật khẩu mới</label>
            <input type="password" placeholder="Ít nhất 6 ký tự"
              value={form.newPassword}
              onChange={e => setForm({ ...form, newPassword: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
              required />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Xác nhận mật khẩu mới</label>
            <input type="password" placeholder="Nhập lại mật khẩu mới"
              value={form.confirmPassword}
              onChange={e => setForm({ ...form, confirmPassword: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
              required />
          </div>
          {error && <p className="text-red-600 text-sm">⚠️ {error}</p>}
          <div className="flex gap-2 mt-1">
            <button type="submit" disabled={isLoading}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors">
              {isLoading ? 'Đang lưu...' : 'Xác nhận'}
            </button>
            <button type="button"
              onClick={() => { setIsOpen(false); setError(''); setForm({ currentPassword: '', newPassword: '', confirmPassword: '' }); }}
              className="px-4 py-2 border border-gray-300 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors">
              Hủy
            </button>
          </div>
        </form>
      )}
    </div>
  );
}