'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Badge from '@/components/ui/Badge';
import { formatCurrency, formatDate } from '@/lib/utils';
import api from '@/lib/api';
import { Search, X, SlidersHorizontal, ChevronRight, Clock, Plus, Users } from 'lucide-react';

interface JobRequest {
  id: string;
  jobTitle: string;
  salaryMin?: number;
  salaryMax?: number;
  quantity?: number;
  description?: string;
  requirements?: string;
  workLocation?: string;
  experienceLevel?: { label: string };
  province?: { name: string };
  district?: { name: string };
  status: string;
  createdAt: string;
  employer?: { companyName?: string; logoUrl?: string; contactPhone?: string; address?: string };
}

interface JobStats { total: number; sent: number; reviewing: number; interviewing: number; hired: number; rejected: number; ended: number; }

function normalize(str: string) {
  return str.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function QuickView({ job, stats, onViewDetail, onClose }: {
  job: JobRequest; stats: JobStats | null;
  onViewDetail: () => void; onClose: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col" style={{ maxHeight: 'calc(100vh - 200px)' }}>
      <div className="p-5 border-b border-gray-100 flex-shrink-0">
        <div className="flex items-start gap-3">
          {job.employer?.logoUrl ? (
            <img src={job.employer.logoUrl} alt="" className="w-12 h-12 rounded-xl object-cover shadow shrink-0" />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-lg shadow shrink-0">
              {job.jobTitle?.[0]?.toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold text-gray-800 leading-snug">{job.jobTitle}</h3>
            <div className="mt-1">
              <Badge status={job.status} />
            </div>
            <div className="flex items-center gap-1 text-gray-400 text-xs mt-1">
              <Clock size={11} /><span>{formatDate(job.createdAt)}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-gray-100 shrink-0"><X size={16} /></button>
        </div>
      </div>
      <div className="overflow-y-auto flex-1 divide-y divide-gray-100">
        {stats && (
          <div className="p-4">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Thống kê</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Cần tuyển', value: job.quantity || 0, color: 'bg-blue-50 text-blue-700' },
                { label: 'Đã tuyển', value: stats.hired, color: 'bg-green-50 text-green-700' },
                { label: 'Đang PV', value: stats.interviewing, color: 'bg-yellow-50 text-yellow-700' },
                { label: 'Còn lại', value: Math.max(0, (job.quantity || 0) - stats.hired), color: 'bg-gray-50 text-gray-600' },
              ].map(s => (
                <div key={s.label} className={`rounded-xl p-3 ${s.color}`}>
                  <p className="text-2xl font-bold">{s.value}</p>
                  <p className="text-xs mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="p-4 flex flex-col gap-2 text-sm">
          {(job.salaryMin || job.salaryMax) && (
            <div className="flex gap-2">
              <span className="text-gray-400 min-w-[100px]">Mức lương</span>
              <span className="font-semibold text-blue-600">
                {job.salaryMin && job.salaryMax
                  ? `${formatCurrency(job.salaryMin)} — ${formatCurrency(job.salaryMax)}`
                  : job.salaryMin ? `Từ ${formatCurrency(job.salaryMin)}` : `Đến ${formatCurrency(job.salaryMax!)}`}
              </span>
            </div>
          )}
          {job.quantity && <div className="flex gap-2"><span className="text-gray-400 min-w-[100px]">Số lượng</span><span>{job.quantity} người</span></div>}
          {job.experienceLevel && <div className="flex gap-2"><span className="text-gray-400 min-w-[100px]">Kinh nghiệm</span><span>{job.experienceLevel.label}</span></div>}
          {job.workLocation && <div className="flex gap-2"><span className="text-gray-400 min-w-[100px]">Địa chỉ</span><span>{job.workLocation}</span></div>}
          {job.province && <div className="flex gap-2"><span className="text-gray-400 min-w-[100px]">Khu vực</span><span>{[job.district?.name, job.province.name].filter(Boolean).join(', ')}</span></div>}
        </div>
        {job.description && (
          <div className="p-4">
            <p className="text-xs text-gray-400 mb-1">Mô tả</p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{job.description}</p>
          </div>
        )}
        {job.requirements && (
          <div className="p-4">
            <p className="text-xs text-gray-400 mb-1">Yêu cầu</p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{job.requirements}</p>
          </div>
        )}
        <div className="p-4 flex flex-col gap-2">
          <button onClick={onViewDetail}
            className="w-full py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 text-sm flex items-center justify-center gap-2">
            <Users size={16} /> Xem ứng viên & chỉnh sửa
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DashboardTuyenDungPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<JobRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<JobRequest | null>(null);
  const [selectedStats, setSelectedStats] = useState<JobStats | null>(null);
  const [search, setSearch] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [salaryFilter, setSalaryFilter] = useState('all');
  const [experienceFilter, setExperienceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [experienceLevels, setExperienceLevels] = useState<any[]>([]);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    fetchJobs();
    api.get('/reference/experience-levels').then(r => setExperienceLevels(r.data)).catch(() => {});
  }, []);

  const fetchJobs = async () => {
    try {
      const r = await api.get('/job-requests/my');
      setJobs(r.data);
      if (r.data.length > 0) {
        setSelectedJob(r.data[0]);
        fetchStats(r.data[0].id);
      }
    } catch { setJobs([]); }
    finally { setIsLoading(false); }
  };

  const fetchStats = async (jobId: string) => {
    try {
      const r = await api.get(`/submissions/stats/${jobId}`);
      setSelectedStats(r.data);
    } catch { setSelectedStats(null); }
  };

  const handleSelectJob = (job: JobRequest) => {
    setSelectedJob(job);
    fetchStats(job.id);
  };

  const filteredJobs = useMemo(() => {
    const now = new Date();
    const q = normalize(search);
    return jobs.filter(job => {
      const matchSearch = !search
        || normalize(job.jobTitle).includes(q)
        || normalize(job.workLocation || '').includes(q)
        || normalize(job.province?.name || '').includes(q)
        || normalize(job.employer?.companyName || '').includes(q);
      const salary = job.salaryMin || job.salaryMax || 0;
      const matchSalary = salaryFilter === 'all'
        || (salaryFilter === 'low' && salary < 5_000_000)
        || (salaryFilter === 'mid' && salary >= 5_000_000 && salary < 10_000_000)
        || (salaryFilter === 'high' && salary >= 10_000_000);
      const matchStatus = statusFilter === 'all' || job.status === statusFilter;
      const diffDays = (now.getTime() - new Date(job.createdAt).getTime()) / (1000 * 60 * 60 * 24);
      const matchDate = dateFilter === 'all' || diffDays <= Number(dateFilter);
      return matchSearch && matchSalary && matchStatus && matchDate;
    });
  }, [jobs, search, salaryFilter, experienceFilter, statusFilter, dateFilter]);

  const hasFilter = salaryFilter !== 'all' || experienceFilter !== 'all' || statusFilter !== 'all' || dateFilter !== 'all';
  const selectClass = "w-full px-3 py-2 border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:border-blue-400 bg-white";

  // MOBILE LAYOUT
  if (isMobile) {
    return (
      <div className="p-4 flex flex-col gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Quản lý tuyển dụng</h1>
          <p className="text-gray-500 text-sm mt-0.5">{isLoading ? 'Đang tải...' : `${filteredJobs.length} tin tuyển dụng`}</p>
        </div>

        <button onClick={() => router.push('/tuyen-dung?showForm=true')}
          className="flex items-center justify-center gap-2 w-full py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors">
          <Plus size={16} /> Đăng tuyển mới
        </button>

        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Tìm theo vị trí, địa điểm..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-400 bg-white" />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
              <X size={14} />
            </button>
          )}
        </div>

        <button onClick={() => setShowFilter(!showFilter)}
          className={`flex items-center justify-center gap-2 w-full py-2.5 rounded-xl border text-sm font-medium transition-all
            ${showFilter || hasFilter ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-gray-200 bg-white text-gray-600'}`}>
          <SlidersHorizontal size={16} /> Lọc{hasFilter ? ' ●' : ''}
        </button>

        {showFilter && (
          <div className="bg-white border border-gray-200 rounded-2xl p-4 flex flex-col gap-4">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Trạng thái</p>
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className={selectClass}>
                <option value="all">Tất cả</option>
                <option value="pending">Chờ duyệt</option>
                <option value="open">Đang mở</option>
                <option value="closed">Đã đóng</option>
              </select>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Mức lương</p>
              <select value={salaryFilter} onChange={e => setSalaryFilter(e.target.value)} className={selectClass}>
                <option value="all">Tất cả</option>
                <option value="low">Dưới 5 triệu</option>
                <option value="mid">5 — 10 triệu</option>
                <option value="high">Trên 10 triệu</option>
              </select>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Kinh nghiệm</p>
              <select value={experienceFilter} onChange={e => setExperienceFilter(e.target.value)} className={selectClass}>
                <option value="all">Tất cả</option>
                {experienceLevels.map(exp => <option key={exp.id} value={exp.id}>{exp.label}</option>)}
              </select>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Thời gian đăng</p>
              <select value={dateFilter} onChange={e => setDateFilter(e.target.value)} className={selectClass}>
                <option value="all">Tất cả</option>
                <option value="7">7 ngày qua</option>
                <option value="30">30 ngày qua</option>
                <option value="90">3 tháng qua</option>
              </select>
            </div>
            {hasFilter && (
              <button onClick={() => { setSalaryFilter('all'); setExperienceFilter('all'); setStatusFilter('all'); setDateFilter('all'); }}
                className="text-sm text-red-500 hover:underline text-left">Xóa bộ lọc</button>
            )}
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent" />
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
            <p className="text-4xl mb-3">📋</p>
            <p className="text-gray-500 font-medium">Chưa có tin tuyển dụng nào</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredJobs.map(job => (
              <div key={job.id}
                onClick={() => router.push(`/dashboard/tuyen-dung/${job.id}`)}
                className="bg-white rounded-2xl border border-gray-200 p-4 cursor-pointer hover:shadow-sm transition-all">
                <div className="flex items-start gap-3 mb-2">
                  {job.employer?.logoUrl ? (
                    <img src={job.employer.logoUrl} alt="" className="w-14 h-14 rounded-xl object-cover shadow shrink-0" />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-lg font-bold shadow shrink-0">
                      {job.jobTitle?.[0]?.toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-gray-800">{job.jobTitle}</h3>
                    <div className="mt-1"><Badge status={job.status} /></div>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 text-xs text-gray-600">
                  {(job.salaryMin || job.salaryMax) && (
                    <p className="text-blue-600 font-semibold">
                      💰 {job.salaryMin && job.salaryMax
                        ? `${formatCurrency(job.salaryMin)} — ${formatCurrency(job.salaryMax)}`
                        : job.salaryMin ? `Từ ${formatCurrency(job.salaryMin)}` : `Đến ${formatCurrency(job.salaryMax!)}`}
                    </p>
                  )}
                  {job.quantity && <p>👥 {job.quantity} người</p>}
                  {(job.workLocation || job.district || job.province) && (
                    <p>📍 {[job.workLocation, job.district?.name, job.province?.name].filter(Boolean).join(', ')}</p>
                  )}
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-gray-400 flex items-center gap-1">
                      <Clock size={11} /> {formatDate(job.createdAt)}
                    </p>
                    <span className="flex items-center gap-0.5 text-xs text-blue-600 font-medium">
                      Xem chi tiết <ChevronRight size={13} />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // DESKTOP LAYOUT
  // Dùng flex column + overflow riêng thay vì sticky để không ảnh hưởng layout cha
  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 64px)' }}>

      {/* PHẦN CỐ ĐỊNH: tiêu đề + search + filter */}
      <div className="flex-shrink-0 bg-gray-50 px-8 pt-8 pb-4 border-b border-gray-200 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Quản lý tuyển dụng</h1>
            <p className="text-gray-500 text-sm mt-1">
              {isLoading ? 'Đang tải...' : `${filteredJobs.length} tin tuyển dụng`}
            </p>
          </div>
          <button onClick={() => router.push('/tuyen-dung?showForm=true')}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors">
            <Plus size={16} /> Đăng tuyển mới
          </button>
        </div>

        <div className="flex gap-3 mb-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Tìm theo vị trí, địa điểm..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-400 bg-white" />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X size={14} />
              </button>
            )}
          </div>
          <button onClick={() => setShowFilter(!showFilter)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all
              ${showFilter || hasFilter ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'}`}>
            <SlidersHorizontal size={16} />
            Lọc{hasFilter ? ' ●' : ''}
          </button>
        </div>

        {showFilter && (
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
            <div className="grid grid-cols-4 gap-4">
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Trạng thái</p>
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className={selectClass}>
                  <option value="all">Tất cả</option>
                  <option value="pending">Chờ duyệt</option>
                  <option value="open">Đang mở</option>
                  <option value="closed">Đã đóng</option>
                </select>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Mức lương</p>
                <select value={salaryFilter} onChange={e => setSalaryFilter(e.target.value)} className={selectClass}>
                  <option value="all">Tất cả</option>
                  <option value="low">Dưới 5 triệu</option>
                  <option value="mid">5 — 10 triệu</option>
                  <option value="high">Trên 10 triệu</option>
                </select>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Kinh nghiệm</p>
                <select value={experienceFilter} onChange={e => setExperienceFilter(e.target.value)} className={selectClass}>
                  <option value="all">Tất cả</option>
                  {experienceLevels.map(exp => <option key={exp.id} value={exp.id}>{exp.label}</option>)}
                </select>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Thời gian đăng</p>
                <select value={dateFilter} onChange={e => setDateFilter(e.target.value)} className={selectClass}>
                  <option value="all">Tất cả</option>
                  <option value="7">7 ngày qua</option>
                  <option value="30">30 ngày qua</option>
                  <option value="90">3 tháng qua</option>
                </select>
              </div>
            </div>
            {hasFilter && (
              <button onClick={() => { setSalaryFilter('all'); setExperienceFilter('all'); setStatusFilter('all'); setDateFilter('all'); }}
                className="mt-3 text-sm text-red-500 hover:underline">
                Xóa bộ lọc
              </button>
            )}
          </div>
        )}
      </div>

      {/* PHẦN CUỘN: danh sách job */}
      <div className="flex-1 overflow-y-auto px-8 py-4">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent" />
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center">
            <p className="text-4xl mb-3">📋</p>
            <p className="text-gray-500 font-medium">Chưa có tin tuyển dụng nào</p>
            {hasFilter && (
              <button onClick={() => { setSalaryFilter('all'); setStatusFilter('all'); setDateFilter('all'); }}
                className="mt-3 text-blue-600 text-sm hover:underline">Xóa bộ lọc</button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4 items-start">
            <div className="flex flex-col gap-3">
              {filteredJobs.map(job => (
                <div key={job.id} onClick={() => handleSelectJob(job)}
                  className={`bg-white rounded-2xl border-2 p-5 cursor-pointer transition-all hover:shadow-sm
                    ${selectedJob?.id === job.id ? 'border-blue-500 shadow-md shadow-blue-100' : 'border-gray-200 hover:border-blue-200'}`}>
                  <div className="flex items-start gap-3">
                    {job.employer?.logoUrl ? (
                      <img src={job.employer.logoUrl} alt="" className="w-12 h-12 rounded-xl object-cover shadow shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-lg font-bold shadow shrink-0">
                        {job.jobTitle?.[0]?.toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-bold text-gray-800 truncate">{job.jobTitle}</h3>
                      <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500 mt-1">
                        {(job.salaryMin || job.salaryMax) && (
                          <span className="text-blue-600 font-semibold text-xs">
                            💰 {job.salaryMin && job.salaryMax
                              ? `${formatCurrency(job.salaryMin)} — ${formatCurrency(job.salaryMax)}`
                              : job.salaryMin ? `Từ ${formatCurrency(job.salaryMin)}` : `Đến ${formatCurrency(job.salaryMax!)}`}
                          </span>
                        )}
                        {job.quantity && <span className="text-xs">👥 {job.quantity} người</span>}
                        {(job.workLocation || job.district || job.province) && (
                          <span className="text-xs">📍 {[job.workLocation, job.district?.name, job.province?.name].filter(Boolean).join(', ')}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-gray-400 text-xs mt-1">
                        <Clock size={11} /><span>{formatDate(job.createdAt)}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <Badge status={job.status} />
                      <span
                        onClick={e => { e.stopPropagation(); router.push(`/dashboard/tuyen-dung/${job.id}`); }}
                        className="flex items-center gap-1 text-xs font-semibold text-blue-600 cursor-pointer">
                        Xem chi tiết <ChevronRight size={13} />
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden lg:block sticky top-4">
              {selectedJob ? (
                <QuickView
                  job={selectedJob}
                  stats={selectedStats}
                  onViewDetail={() => router.push(`/dashboard/tuyen-dung/${selectedJob.id}`)}
                  onClose={() => { setSelectedJob(null); setSelectedStats(null); }}
                />
              ) : (
                <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center">
                  <p className="text-3xl mb-2">👆</p>
                  <p className="text-gray-400 text-sm">Chọn một tin để xem nhanh</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}