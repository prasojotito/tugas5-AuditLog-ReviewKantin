import { api } from './client';
import type { ApiResponse, AuditLog, AuditLogListData } from '../types';

export interface AuditLogQuery {
  page?: number;
  pageSize?: number;
  action?: string;
  targetTable?: string;
  targetId?: number | string;
  userId?: number | string;
  from?: string;
  to?: string;
}

function buildParams(query: AuditLogQuery): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  if (query.page !== undefined) params.page = query.page;
  if (query.pageSize !== undefined) params.pageSize = query.pageSize;
  if (query.action?.trim()) params.action = query.action.trim();
  if (query.targetTable?.trim()) params.targetTable = query.targetTable.trim();
  if (query.targetId !== undefined && String(query.targetId).trim() !== '') {
    params.targetId = String(query.targetId).trim();
  }
  if (query.userId !== undefined && String(query.userId).trim() !== '') {
    params.userId = String(query.userId).trim();
  }
  if (query.from?.trim()) params.from = query.from.trim();
  if (query.to?.trim()) params.to = query.to.trim();
  return params;
}

export const auditLogsApi = {
  list: async (query: AuditLogQuery = {}): Promise<AuditLogListData> => {
    const res = await api.get<ApiResponse<AuditLogListData>>('/audit-logs', {
      params: buildParams(query),
    });
    return res.data.data;
  },

  getById: async (id: number): Promise<AuditLog> => {
    const res = await api.get<ApiResponse<AuditLog>>(`/audit-logs/${id}`);
    return res.data.data;
  },
};

