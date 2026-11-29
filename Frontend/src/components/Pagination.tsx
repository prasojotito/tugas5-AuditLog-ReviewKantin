import { motion } from 'motion/react';
import type { Pagination as PaginationMeta } from '../types';

interface Props {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  disabled?: boolean;
  itemLabel?: string;
}

export function Pagination({ meta, onPageChange, disabled, itemLabel = 'warung' }: Props) {
  const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit));
  if (totalPages <= 1) return null;

  return (
    <nav className="pagination" aria-label="Navigasi halaman">
      <motion.button
        type="button"
        className="btn btn-outline"
        disabled={disabled || meta.page <= 1}
        onClick={() => onPageChange(meta.page - 1)}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      >
        ← Sebelumnya
      </motion.button>
      <span className="pagination-pill">
        Halaman <strong>{meta.page}</strong> dari <strong>{totalPages}</strong> ·{' '}
        <span className="muted">
          {meta.total} {itemLabel}
        </span>
      </span>
      <motion.button
        type="button"
        className="btn btn-outline"
        disabled={disabled || meta.page >= totalPages}
        onClick={() => onPageChange(meta.page + 1)}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      >
        Selanjutnya →
      </motion.button>
    </nav>
  );
}
