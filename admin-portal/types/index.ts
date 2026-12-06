export interface User {
  id: string;
  email?: string;
  phone?: string;
  role: 'worker' | 'employer' | 'admin';
  isActive: boolean;
  emailVerified: boolean;
  twoFactorEnabled?: boolean;
  createdAt?: string;
}

export interface Worker {
  id: string;
  userId: string;
  fullName: string;
  phone?: string;
  email?: string;
  skills?: string[];
  status: 'pending' | 'approved' | 'rejected';
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  desiredArea?: string;
  desiredSalaryMin?: number;
  desiredSalaryMax?: number;
  experienceYears?: string;
  experienceDescription?: string;
  cvUrl?: string;
  createdAt: string;
  updatedAt?: string;
  user?: User;
}

export interface Employer {
  id: string;
  userId: string;
  companyName?: string;
  contactPhone?: string;
  address?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  user?: User;
}

export interface JobRequest {
  id: string;
  employerId: string;
  jobTitle?: string;
  salaryMin?: number;
  salaryMax?: number;
  status: 'open' | 'closed';
  createdAt: string;
  employer?: Employer;
}

export interface Submission {
  id: string;
  workerId: string;
  jobRequestId: string;
  status: 'sent' | 'accepted' | 'rejected';
  createdAt: string;
  worker?: Worker;
  jobRequest?: JobRequest;
}

export interface ActivityLog {
  id: string;
  userId?: string;
  action: string;
  entity?: string;
  entityId?: string;
  detail?: string;
  createdAt: string;
  user?: User;
}