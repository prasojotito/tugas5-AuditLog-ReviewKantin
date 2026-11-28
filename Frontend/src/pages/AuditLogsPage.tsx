import { useEffect, useState, type FormEvent } from 'react';
import { auditLogsApi, type AuditLogQuery } from '../api/auditLogs';
import { parseApiError, type ParsedError } from '../api/errors';
import { Pagination } from '../components/Pagination';
import type { AuditLog, AuditLogPagination } from '../types';

interface FilterFormState {
  action: string;
  targetTable: string;
  targetId: string;
  userId: string;
  from: string;
  to: string;
  pageSize: number;
}

const DEFAULT_FILTERS: FilterFormState = {
  action: '',
  targetTable: '',
  targetId: '',
  userId: '',
  from: '',
  to: '',
  pageSize: 20,
};

const ACTION_SUGGESTIONS = [
  'LOGIN',
  'LOGOUT',
  'CREATE_STALL',
  'UPDATE_STALL',
  'DELETE_STALL',
  'CREATE_REVIEW',
  'DELETE_REVIEW',
];

const TABLE_SUGGESTIONS = ['USERS', 'STALLS', 'MENU_ITEMS', 'REVIEWS'];

function formatDateTime(value: string | null): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(date);
}

function readMetaString(metadata: Record<string, unknown> | null, key: string): string {
  if (!metadata || !(key in metadata)) return '-';
  const val = metadata[key];
  if (val === null || val === undefined || val === '') return '-';
  return typeof val === 'string' ? val : String(val);
}

function getActionBadgeClass(action: string): string {
  const upper = action.toUpperCase();
  if (upper.includes('DELETE') || upper.includes('REMOVE')) return 'audit-badge audit-badge-danger';
  if (upper.includes('CREATE') || upper.includes('LOGIN')) return 'audit-badge audit-badge-success';
  if (upper.includes('UPDATE') || upper.includes('EDIT')) return 'audit-badge audit-badge-warn';
  if (upper.includes('LOGOUT')) return 'audit-badge audit-badge-neutral';
  return 'audit-badge';
}

export function AuditLogsPage() {
  const [form, setForm] = useState<FilterFormState>(DEFAULT_FILTERS);
  const [applied, setApplied] = useState<FilterFormState>(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [pagination, setPagination] = useState<AuditLogPagination>({
    page: 1,
    pageSize: 20,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ParsedError | null>(null);

  // State untuk Modal Detail
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AuditLog | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<ParsedError | null>(null);

  useEffect(() => {
    let cancelled = false;
    const query: AuditLogQuery = {
      page,
      pageSize: applied.pageSize,
      action: applied.action || undefined,
      targetTable: applied.targetTable || undefined,
      targetId: applied.targetId || undefined,
      userId: applied.userId || undefined,
      from: applied.from || undefined,
      to: applied.to || undefined,
    };

    auditLogsApi
      .list(query)
      .then((result) => {
        if (cancelled) return;
        setLogs(result.items);
        setPagination(result.pagination);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(parseApiError(err));
        setLogs([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [applied, page]);

  // Tutup modal dengan tombol Escape
  useEffect(() => {
    if (selectedId === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedId(null);
        setDetail(null);
        setDetailError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId]);

  const handleFilterSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setPage(1);
    setApplied({ ...form });
  };

  const handleReset = () => {
    setLoading(true);
    setError(null);
    setForm(DEFAULT_FILTERS);
    setApplied(DEFAULT_FILTERS);
    setPage(1);
  };

  const handlePageChange = (nextPage: number) => {
    setLoading(true);
    setError(null);
    setPage(nextPage);
  };

  const handleOpenDetail = async (id: number) => {
    setSelectedId(id);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const data = await auditLogsApi.getById(id);
      setDetail(data);
    } catch (err) {
      setDetailError(parseApiError(err));
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCloseDetail = () => {
    setSelectedId(null);
    setDetail(null);
    setDetailError(null);
  };

  const paginationMeta = {
    page: pagination.page,
    limit: pagination.pageSize,
    total: pagination.total,
  };

  const hasActiveFilter = Boolean(
    applied.action ||
      applied.targetTable ||
      applied.targetId ||
      applied.userId ||
      applied.from ||
      applied.to ||
      applied.pageSize !== DEFAULT_FILTERS.pageSize,
  );

  return (
    <section className="audit-page" aria-labelledby="audit-page-title">
      <div className="audit-header">
        <div>
          <span className="auth-eyebrow">Panel Admin</span>
          <h1 id="audit-page-title">Audit Log Aktivitas</h1>
          <p className="muted">
            Pantau catatan aktivitas sistem termasuk autentikasi dan perubahan data secara kronologis.
          </p>
        </div>
        <div className="audit-summary-pill">
          Total: <strong>{pagination.total}</strong> catatan
        </div>
      </div>

      <form className="card audit-filter-card" onSubmit={handleFilterSubmit} noValidate>
        <div className="audit-filter-grid">
          <div className="form-group">
            <label htmlFor="filter-action">Action</label>
            <input
              id="filter-action"
              type="text"
              list="audit-action-options"
              placeholder="Contoh: LOGIN, LOGOUT"
              value={form.action}
              onChange={(e) => setForm((prev) => ({ ...prev, action: e.target.value }))}
            />
            <datalist id="audit-action-options">
              {ACTION_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
            {error?.fieldErrors.action && (
              <span className="field-error">{error.fieldErrors.action}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="filter-target-table">Target Table</label>
            <input
              id="filter-target-table"
              type="text"
              list="audit-table-options"
              placeholder="Contoh: USERS, STALLS"
              value={form.targetTable}
              onChange={(e) => setForm((prev) => ({ ...prev, targetTable: e.target.value }))}
            />
            <datalist id="audit-table-options">
              {TABLE_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
            {error?.fieldErrors.targetTable && (
              <span className="field-error">{error.fieldErrors.targetTable}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="filter-target-id">Target ID</label>
            <input
              id="filter-target-id"
              type="number"
              min={1}
              placeholder="ID target"
              value={form.targetId}
              onChange={(e) => setForm((prev) => ({ ...prev, targetId: e.target.value }))}
            />
            {error?.fieldErrors.targetId && (
              <span className="field-error">{error.fieldErrors.targetId}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="filter-user-id">User ID</label>
            <input
              id="filter-user-id"
              type="number"
              min={1}
              placeholder="ID user"
              value={form.userId}
              onChange={(e) => setForm((prev) => ({ ...prev, userId: e.target.value }))}
            />
            {error?.fieldErrors.userId && (
              <span className="field-error">{error.fieldErrors.userId}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="filter-from">Dari Tanggal</label>
            <input
              id="filter-from"
              type="date"
              value={form.from}
              onChange={(e) => setForm((prev) => ({ ...prev, from: e.target.value }))}
            />
            {error?.fieldErrors.from && (
              <span className="field-error">{error.fieldErrors.from}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="filter-to">Sampai Tanggal</label>
            <input
              id="filter-to"
              type="date"
              value={form.to}
              onChange={(e) => setForm((prev) => ({ ...prev, to: e.target.value }))}
            />
            {error?.fieldErrors.to && <span className="field-error">{error.fieldErrors.to}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="filter-page-size">Baris per Halaman</label>
            <select
              id="filter-page-size"
              value={form.pageSize}
              onChange={(e) => setForm((prev) => ({ ...prev, pageSize: Number(e.target.value) }))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={loading}>
            Terapkan Filter
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleReset}
            disabled={loading && !hasActiveFilter}
          >
            Reset
          </button>
        </div>
      </form>

      {error && (
        <div className="alert alert-error" role="alert">
          <strong>Gagal memuat audit log.</strong> {error.message}
        </div>
      )}

      <div className="card audit-table-card">
        {loading ? (
          <div className="state-box" aria-live="polite">
            <div className="spinner" aria-hidden="true" />
            <p className="muted">Memuat daftar audit log...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="state-box">
            <div className="state-emoji" aria-hidden="true">
              📋
            </div>
            <h2>Belum ada audit log</h2>
            <p className="muted">
              {hasActiveFilter
                ? 'Tidak ada catatan audit yang cocok dengan filter yang dipilih.'
                : 'Belum ada aktivitas yang tercatat di sistem.'}
            </p>
          </div>
        ) : (
          <div className="audit-table-wrap">
            <table className="audit-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Waktu</th>
                  <th>Pengguna</th>
                  <th>Action</th>
                  <th>Target Table</th>
                  <th>Target ID</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="audit-mono">#{log.id}</td>
                    <td className="audit-nowrap">{formatDateTime(log.createdAt)}</td>
                    <td>
                      <div className="audit-user-cell">
                        <strong>{log.userName}</strong>
                        <span className="muted">{log.userEmail}</span>
                      </div>
                    </td>
                    <td>
                      <span className={getActionBadgeClass(log.action)}>{log.action}</span>
                    </td>
                    <td className="audit-mono">{log.targetTable}</td>
                    <td className="audit-mono">{log.targetId}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => void handleOpenDetail(log.id)}
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!loading && !error && (
        <Pagination
          meta={paginationMeta}
          onPageChange={handlePageChange}
          disabled={loading}
          itemLabel="catatan"
        />
      )}

      {selectedId !== null && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="audit-detail-modal-title"
          onClick={handleCloseDetail}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="auth-eyebrow">Detail Audit Log</span>
                <h2 id="audit-detail-modal-title">Catatan #{selectedId}</h2>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleCloseDetail}
                aria-label="Tutup modal detail"
              >
                Tutup
              </button>
            </div>

            {detailLoading && (
              <div className="state-box">
                <div className="spinner" aria-hidden="true" />
                <p className="muted">Memuat detail audit log...</p>
              </div>
            )}

            {detailError && (
              <div className="alert alert-error" role="alert">
                <strong>Gagal memuat detail.</strong> {detailError.message}
              </div>
            )}

            {detail && !detailLoading && (
              <div className="audit-detail-body">
                <div className="info-grid">
                  <div className="info-item">
                    <span className="info-label">ID</span>
                    <strong>#{detail.id}</strong>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Waktu</span>
                    <span>{formatDateTime(detail.createdAt)}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Action</span>
                    <span>
                      <span className={getActionBadgeClass(detail.action)}>{detail.action}</span>
                    </span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Target</span>
                    <span className="audit-mono">
                      {detail.targetTable} #{detail.targetId}
                    </span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Pengguna</span>
                    <strong>
                      {detail.userName} (ID: {detail.userId})
                    </strong>
                    <span className="muted">{detail.userEmail}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Result</span>
                    <span className="audit-mono">{readMetaString(detail.metadata, 'result')}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">IP Address</span>
                    <span className="audit-mono">
                      {readMetaString(detail.metadata, 'ip_address')}
                    </span>
                  </div>
                </div>

                <div className="audit-meta-block">
                  <span className="info-label">User Agent</span>
                  <p className="audit-user-agent">
                    {readMetaString(detail.metadata, 'user_agent')}
                  </p>
                </div>

                <div className="audit-meta-block">
                  <span className="info-label">Metadata (JSON)</span>
                  {detail.metadata ? (
                    <pre className="audit-json-pre">
                      <code>{JSON.stringify(detail.metadata, null, 2)}</code>
                    </pre>
                  ) : (
                    <p className="muted">Tidak ada metadata tambahan.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
