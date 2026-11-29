export type Role = 'admin' | 'owner' | 'customer';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface Stall {
  id: number;
  ownerId: number;
  name: string;
  category: string | null;
  location: string | null;
  description: string | null;
  avgRating: number;
  reviewCount: number;
  isPopular: boolean;
}

export interface MenuItem {
  id: number;
  stallId: number;
  name: string;
  price: number;
  isAvailable: boolean;
}

export interface Review {
  id: number;
  stallId: number;
  userId: number;
  rating: number;
  comment: string | null;
  likeCount: number;
  createdAt: string | null;
  updatedAt: string | null;
  user: {
    id: number;
    name: string;
  };
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
}

// Bentuk error dari backend (Tugas 3)
export interface FieldError {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  status: 'fail' | 'error';
  message: string;
  errors?: FieldError[];
}

// Bentuk respons sukses dari backend
export interface ApiResponse<T> {
  status: 'success';
  data: T;
}

export interface ListResponse<T> {
  status: 'success';
  data: T[];
  meta: Pagination;
}

export interface AuditLog {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  action: string;
  targetTable: string;
  targetId: number;
  metadata: Record<string, unknown> | null;
  createdAt: string | null;
}

export interface AuditLogPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface AuditLogListData {
  items: AuditLog[];
  pagination: AuditLogPagination;
}
