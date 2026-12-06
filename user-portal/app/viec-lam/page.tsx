'use client';

import { useState, useEffect, useMemo } from 'react';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { formatCurrency, formatDate, removeAccents } from '@/lib/utils';
import api from '@/lib/api';
import { JobRequest } from '@/types';
import { Search, X, SlidersHorizontal, ChevronRight, Clock, ChevronLeft } from 'lucide-react';

interface JobRequestWithEmployer extends JobRequest {
  employer?: { companyName?: string; contactPhone?: string; address?: string; };
  description?: string;
  requirements?: string;
  workLocation?: string;
  experienceLevelId?: number;
  provinceId?: number;
  districtId?: number;
}

interface ExperienceLevel { id: number; value: string; label: string; }
interface Province { id: number; name: string; }
interface District { id: number; name: string; provinceId: number; }

const JOBS_PER_PAGE = 5;

function JobCard({ job, onClick, isSelected }: {
  job: JobRequestWithEmployer; onClick: () => void; isSelected: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left transition-all duration-200 rounded-xl border-2 p-5 bg-white hover:shadow-md hover:-translate-y-0.5
        ${isSelected ? 'border-blue-500 shadow-md shadow-blue-100' : 'border-gray-100 hover:border-blue-200'}`}
    >
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-2xl flex-shrink-0">
          {(job.employer?.companyName || job.jobTitle)?.[0]?.toUpperCase() || 'J'}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-bold text-gray-800 leading-snug line-clamp-2">{job.jobTitle}</h2>
          {job.employer?.companyName && <p className="text-sm text-gray-600 mt-0.5 truncate">{job.employer.companyName}</p>}
          {job.employer?.address && <p className="text-xs text-gray-400 mt-0.5 truncate">{job.employer.address}</p>}
        </div>
        <Badge status={job.status} />
      </div>
      {(job.salaryMin || job.salaryMax) && (
        <div className="flex items-center gap-1.5 text-blue-600 font-semibold text-sm mb-3 bg-blue-50 px-3 py-1.5 rounded-lg w-fit">
          <span>💰</span>
          <span>
            {job.salaryMin && job.salaryMax
              ? `${formatCurrency(job.salaryMin)} — ${formatCurrency(job.salaryMax)}`
              : job.salaryMin ? `Từ ${formatCurrency(job.salaryMin)}` : `Đến ${formatCurrency(job.salaryMax!)}`}
          </span>
        </div>
      )}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 text-gray-400 text-xs">
          <Clock size={12} /><span>{formatDate(job.createdAt)}</span>
        </div>
        <div className={`flex items-center gap-1 text-xs font-semibold transition-colors ${isSelected ? 'text-blue-600' : 'text-gray-400'}`}>
          Xem chi tiết <ChevronRight size={14} />
        </div>
      </div>
    </button>
  );
}

function JobDetail({ job, onClose }: { job: JobRequestWithEmployer; onClose: () => void }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col" style={{ maxHeight: 'calc(100vh - 120px)' }}>
      <div className="p-6 border-b border-gray-100 flex-shrink-0">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-2xl flex-shrink-0">
            {(job.employer?.companyName || job.jobTitle)?.[0]?.toUpperCase() || 'J'}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold text-gray-800 leading-snug">{job.jobTitle}</h2>
            {job.employer?.companyName && <p className="text-sm text-gray-600 mt-0.5">{job.employer.companyName}</p>}
            {job.employer?.address && <p className="text-xs text-gray-400 mt-0.5">{job.employer.address}</p>}
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 transition-colors lg:hidden flex-shrink-0">
            <X size={20} />
          </button>
        </div>
      </div>
      <div className="overflow-y-auto flex-1 divide-y divide-gray-100">
        <div className="px-6 py-4"><p className="text-xs text-gray-400 mb-1">Trạng thái</p><Badge status={job.status} /></div>
        <div className="px-6 py-4"><p className="text-xs text-gray-400 mb-1">Ngày đăng</p><p className="text-sm text-gray-800">{formatDate(job.createdAt)}</p></div>
        <div className="px-6 py-4"><p className="text-xs text-gray-400 mb-1">Mô tả công việc</p><p className="text-sm text-gray-800 leading-relaxed">{job.description || 'Chưa có mô tả'}</p></div>
        <div className="px-6 py-4"><p className="text-xs text-gray-400 mb-1">Yêu cầu</p><p className="text-sm text-gray-800 leading-relaxed">{job.requirements || 'Chưa có yêu cầu cụ thể'}</p></div>
        <div className="px-6 py-4"><p className="text-xs text-gray-400 mb-1">Địa chỉ làm việc</p><p className="text-sm text-gray-800">{job.workLocation || 'Chưa cập nhật'}</p></div>
        <div className="px-6 py-4">
          <p className="text-xs text-gray-400 mb-1">Mức lương</p>
          <p className="text-sm font-bold text-blue-600">
            {job.salaryMin && job.salaryMax
              ? `${formatCurrency(job.salaryMin)} — ${formatCurrency(job.salaryMax)}`
              : job.salaryMin ? `Từ ${formatCurrency(job.salaryMin)}`
              : job.salaryMax ? `Đến ${formatCurrency(job.salaryMax)}` : 'Thỏa thuận'}
          </p>
        </div>
        <div className="px-6 py-4"><p className="text-xs text-gray-400 mb-1">Liên hệ nhà tuyển dụng</p><p className="text-sm font-bold text-gray-800">{job.employer?.contactPhone ? `📞 ${job.employer.contactPhone}` : 'Chưa cập nhật'}</p></div>
        <div className="px-6 py-5 flex flex-col gap-3">
          <a href="/ho-so"><Button size="lg" className="w-full">👷 Cập nhật hồ sơ để ứng tuyển</Button></a>
          <a href="/thong-bao"><Button size="md" variant="outline" className="w-full">🔔 Xem thông báo việc làm</Button></a>
        </div>
      </div>
    </div>
  );
}

export default function ViecLamPage() {
  const [jobs, setJobs] = useState<JobRequestWithEmployer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobRequestWithEmployer | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [experienceLevels, setExperienceLevels] = useState<ExperienceLevel[]>([]);
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);

  const [salaryFilter, setSalaryFilter] = useState('all');
  const [experienceFilter, setExperienceFilter] = useState('all');
  const [provinceFilter, setProvinceFilter] = useState('all');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [customDays, setCustomDays] = useState('');

  useEffect(() => {
    api.get('/job-requests')
      .then((r) => {
        const openJobs = (r.data as JobRequestWithEmployer[]).filter(j => j.status === 'open');
        setJobs(openJobs);
        if (openJobs.length > 0) setSelectedJob(openJobs[0]);
      })
      .catch(() => setJobs([]))
      .finally(() => setIsLoading(false));

    api.get('/reference/experience-levels').then(r => setExperienceLevels(r.data)).catch(() => {});
    api.get('/reference/provinces').then(r => setProvinces(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (provinceFilter !== 'all') {
      api.get(`/reference/districts/${provinceFilter}`).then(r => setDistricts(r.data)).catch(() => {});
      setDistrictFilter('all');
    } else {
      setDistricts([]);
      setDistrictFilter('all');
    }
  }, [provinceFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, salaryFilter, experienceFilter, provinceFilter, districtFilter, dateFilter, customDays]);

  const filteredJobs = useMemo(() => {
    const now = new Date();
    return jobs.filter((job) => {
      const matchSearch = !search
        || removeAccents(job.jobTitle).includes(removeAccents(search))
        || removeAccents(job.employer?.companyName || '').includes(removeAccents(search))
        || removeAccents(job.workLocation || '').includes(removeAccents(search));

      const salary = job.salaryMin || job.salaryMax || 0;
      const matchSalary =
        salaryFilter === 'all' ||
        (salaryFilter === 'low' && salary < 5_000_000) ||
        (salaryFilter === 'mid' && salary >= 5_000_000 && salary < 10_000_000) ||
        (salaryFilter === 'high' && salary >= 10_000_000);

      const matchExperience = experienceFilter === 'all' || job.experienceLevelId === Number(experienceFilter);
      const matchProvince = provinceFilter === 'all' || job.provinceId === Number(provinceFilter);
      const matchDistrict = districtFilter === 'all' || job.districtId === Number(districtFilter);

      const diffDays = (now.getTime() - new Date(job.createdAt).getTime()) / (1000 * 60 * 60 * 24);
      const matchDate =
        dateFilter === 'all' ? true :
        dateFilter === 'custom' ? (customDays !== '' && diffDays <= Number(customDays)) :
        diffDays <= Number(dateFilter);

      return matchSearch && matchSalary && matchExperience && matchProvince && matchDistrict && matchDate;
    });
  }, [jobs, search, salaryFilter, experienceFilter, provinceFilter, districtFilter, dateFilter, customDays]);

  const totalPages = Math.ceil(filteredJobs.length / JOBS_PER_PAGE);
  const pagedJobs = filteredJobs.slice((currentPage - 1) * JOBS_PER_PAGE, currentPage * JOBS_PER_PAGE);
  const hasFilter = salaryFilter !== 'all' || experienceFilter !== 'all' || provinceFilter !== 'all' || dateFilter !== 'all';

  const resetFilter = () => {
    setSalaryFilter('all'); setExperienceFilter('all');
    setProvinceFilter('all'); setDistrictFilter('all');
    setDateFilter('all'); setCustomDays('');
  };

  const selectClass = "w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-700 focus:outline-none focus:border-blue-400 bg-white";

  return (
    <div className="max-w-6xl mx-auto px-4">

      {/* ── Phần cố định khi cuộn ── */}
      <div className="sticky top-0 z-40 bg-gray-50 pt-6 pb-3">
        {/* Tiêu đề */}
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-gray-800 mb-1">Việc làm đang tuyển</h1>
          <p className="text-gray-500 text-sm">{isLoading ? 'Đang tải...' : `${filteredJobs.length} việc làm phù hợp`}</p>
        </div>

        {/* Tìm kiếm */}
        <div className="flex gap-3 mb-3">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Tìm theo tên việc làm, công ty, khu vực..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 bg-white"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X size={16} />
              </button>
            )}
          </div>
          <button
            onClick={() => setShowFilter(!showFilter)}
            className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium transition-all
              ${showFilter || hasFilter ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'}`}
          >
            <SlidersHorizontal size={16} />
            Lọc{hasFilter ? ' ●' : ''}
          </button>
        </div>

        {/* Bộ lọc combobox */}
        {showFilter && (
          <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Mức lương</p>
                <select value={salaryFilter} onChange={e => setSalaryFilter(e.target.value)} className={selectClass}>
                  <option value="all">Tất cả mức lương</option>
                  <option value="low">Dưới 5 triệu</option>
                  <option value="mid">5 — 10 triệu</option>
                  <option value="high">Trên 10 triệu</option>
                </select>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Kinh nghiệm</p>
                <select value={experienceFilter} onChange={e => setExperienceFilter(e.target.value)} className={selectClass}>
                  <option value="all">Tất cả kinh nghiệm</option>
                  {experienceLevels.map(exp => (
                    <option key={exp.id} value={exp.id}>{exp.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Tỉnh / Thành phố</p>
                <select value={provinceFilter} onChange={e => setProvinceFilter(e.target.value)} className={selectClass}>
                  <option value="all">Tất cả tỉnh/thành</option>
                  {provinces.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Quận / Huyện</p>
                <select
                  value={districtFilter}
                  onChange={e => setDistrictFilter(e.target.value)}
                  disabled={provinceFilter === 'all'}
                  className={`${selectClass} disabled:opacity-40 disabled:cursor-not-allowed`}
                >
                  <option value="all">Tất cả quận/huyện</option>
                  {districts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>

              <div className="col-span-2 lg:col-span-4">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Thời gian đăng</p>
                <div className="flex gap-2">
                  <select value={dateFilter} onChange={e => { setDateFilter(e.target.value); setCustomDays(''); }}
                    className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-700 focus:outline-none focus:border-blue-400 bg-white">
                    <option value="all">Tất cả thời gian</option>
                    <option value="0">Hôm nay</option>
                    <option value="1">Hôm qua</option>
                    <option value="2">2 ngày qua</option>
                    <option value="3">3 ngày qua</option>
                    <option value="7">7 ngày qua</option>
                    <option value="30">30 ngày qua</option>
                    <option value="custom">Tuỳ chỉnh số ngày</option>
                  </select>
                  {dateFilter === 'custom' && (
                    <input
                      type="number" min="1" placeholder="Nhập số ngày"
                      value={customDays} onChange={e => setCustomDays(e.target.value)}
                      className="w-36 px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-blue-400 bg-white"
                    />
                  )}
                </div>
              </div>

            </div>

            {hasFilter && (
              <button onClick={resetFilter} className="mt-4 text-sm text-red-500 hover:underline">
                Xoá tất cả bộ lọc
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Nội dung cuộn ── */}
      <div className="py-4">
        {isLoading ? (
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-xl border-2 border-gray-100 p-5 animate-pulse">
                <div className="flex gap-4 mb-4">
                  <div className="w-16 h-16 rounded-xl bg-gray-200" />
                  <div className="flex-1">
                    <div className="h-5 bg-gray-200 rounded w-3/4 mb-2" />
                    <div className="h-3 bg-gray-100 rounded w-1/2 mb-1" />
                    <div className="h-3 bg-gray-100 rounded w-1/3" />
                  </div>
                </div>
                <div className="h-7 bg-gray-100 rounded-lg w-40 mb-3" />
                <div className="h-3 bg-gray-100 rounded w-1/4" />
              </div>
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
            <p className="text-5xl mb-4">🔍</p>
            <p className="text-lg font-semibold text-gray-700 mb-2">
              {search || hasFilter ? 'Không tìm thấy việc làm phù hợp' : 'Chưa có việc làm nào'}
            </p>
            <p className="text-gray-400 text-sm">
              {search || hasFilter ? 'Thử thay đổi từ khoá hoặc bộ lọc' : 'Hãy quay lại sau nhé!'}
            </p>
            {(search || hasFilter) && (
              <button onClick={() => { setSearch(''); resetFilter(); }} className="mt-4 text-blue-600 text-sm font-medium hover:underline">
                Xoá bộ lọc
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-6 items-start">
            {/* Danh sách */}
            <div className="flex flex-col gap-3">
              {pagedJobs.map(job => (
                <JobCard key={job.id} job={job} onClick={() => setSelectedJob(job)} isSelected={selectedJob?.id === job.id} />
              ))}

              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <p className="text-sm text-gray-400">Trang {currentPage}/{totalPages}</p>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
                      className="flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:border-blue-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                      <ChevronLeft size={16} /> Trước
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                      <button key={page} onClick={() => setCurrentPage(page)}
                        className={`w-9 h-9 rounded-lg border text-sm font-medium transition-all
                          ${currentPage === page ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-200 text-gray-600 hover:border-blue-300'}`}>
                        {page}
                      </button>
                    ))}
                    <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
                      className="flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:border-blue-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                      Sau <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Chi tiết cố định */}
            <div className="hidden lg:block sticky top-48">
              {selectedJob && <JobDetail job={selectedJob} onClose={() => setSelectedJob(null)} />}
            </div>
          </div>
        )}
      </div>

      {/* Mobile bottom sheet */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedJob(null)} />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl max-h-[85vh] overflow-y-auto">
            <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mt-3 mb-2" />
            <JobDetail job={selectedJob} onClose={() => setSelectedJob(null)} />
          </div>
        </div>
      )}
    </div>
  );
}